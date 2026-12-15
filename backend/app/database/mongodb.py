import logging
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config.settings import get_settings

logger = logging.getLogger("docpoint.db")

_client: Optional[MongoClient] = None
_db_override: Optional[Database] = None

REQUIRED_COLLECTIONS = (
    "users",
    "documents",
    "analyses",
    "chat_history",
    "usage_logs",
    "refresh_tokens",
    "revoked_tokens",
    "document_chunks",
)


def set_database_override(db: Optional[Database]) -> None:
    """Allow tests to inject an isolated database instance (e.g. mongomock)."""
    global _db_override
    _db_override = db


def connect_to_mongo() -> Optional[Database]:
    """Initialize MongoDB Atlas connection, collections, and required indexes."""
    global _client
    if _db_override is not None:
        ensure_collections_and_indexes(_db_override)
        return _db_override

    settings = get_settings()
    if not settings.MONGODB_URI:
        logger.warning(
            "MONGODB_URI is not configured or still contains placeholder password. "
            "Database operations will fail until backend/.env is configured."
        )
        return None

    try:
        _client = MongoClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
            socketTimeoutMS=15000,
        )
        _client.admin.command("ping")
        db = _client[settings.DATABASE_NAME]
        ensure_collections_and_indexes(db)
        logger.info("Connected to MongoDB database '%s' and verified collections/indexes.", settings.DATABASE_NAME)
        return db
    except PyMongoError as exc:
        logger.error("MongoDB connection failed during startup: %s", exc)
        _client = None
        return None


def close_mongo_connection() -> None:
    """Gracefully close MongoDB client on shutdown."""
    global _client
    if _client is not None:
        _client.close()
        _client = None
        logger.info("MongoDB connection closed.")


def get_database() -> Database:
    """Return active MongoDB Database or raise 503 if unavailable."""
    if _db_override is not None:
        return _db_override

    settings = get_settings()
    if _client is None:
        connect_to_mongo()

    if _client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is not available. Configure MONGODB_URI in backend/.env.",
        )
    return _client[settings.DATABASE_NAME]


def ping_database() -> dict[str, Any]:
    """Check database connectivity without exposing credentials."""
    if _db_override is not None:
        return {"connected": True, "database": _db_override.name}

    settings = get_settings()
    if not settings.MONGODB_URI:
        return {
            "connected": False,
            "database": settings.DATABASE_NAME,
            "error": "MONGODB_URI is not configured in backend/.env.",
        }

    try:
        if _client is None:
            connect_to_mongo()
        if _client is None:
            return {
                "connected": False,
                "database": settings.DATABASE_NAME,
                "error": "Unable to establish MongoDB connection.",
            }
        _client.admin.command("ping")
        return {"connected": True, "database": settings.DATABASE_NAME}
    except PyMongoError as exc:
        return {
            "connected": False,
            "database": settings.DATABASE_NAME,
            "error": str(exc),
        }


def ensure_collections_and_indexes(db: Database) -> None:
    """Idempotently initialize collections and create indexes for DocPoint."""
    existing = set(db.list_collection_names())
    for col_name in REQUIRED_COLLECTIONS:
        if col_name not in existing:
            try:
                db.create_collection(col_name)
            except Exception:
                # Ignore race conditions if created concurrently
                pass

    # 1. users
    db["users"].create_index([("email", ASCENDING)], unique=True)
    db["users"].create_index([("created_at", DESCENDING)])

    # 2. documents
    db["documents"].create_index([("user_id", ASCENDING)])
    db["documents"].create_index([("created_at", DESCENDING)])
    db["documents"].create_index([("processing_status", ASCENDING)])
    db["documents"].create_index([("user_id", ASCENDING), ("created_at", DESCENDING)])

    # 3. analyses
    db["analyses"].create_index([("user_id", ASCENDING)])
    db["analyses"].create_index([("document_id", ASCENDING)])
    db["analyses"].create_index([("created_at", DESCENDING)])
    db["analyses"].create_index([("user_id", ASCENDING), ("document_id", ASCENDING)], unique=True)

    # 4. chat_history (multiple conversations per user & document)
    try:
        existing_chat_indexes = db["chat_history"].index_information()
        if "user_id_1_document_id_1" in existing_chat_indexes and existing_chat_indexes["user_id_1_document_id_1"].get("unique"):
            db["chat_history"].drop_index("user_id_1_document_id_1")
    except Exception:
        pass
    db["chat_history"].create_index([("user_id", ASCENDING)])
    db["chat_history"].create_index([("document_id", ASCENDING)])
    db["chat_history"].create_index([("user_id", ASCENDING), ("document_id", ASCENDING)])
    db["chat_history"].create_index(
        [("user_id", ASCENDING), ("document_id", ASCENDING), ("conversation_id", ASCENDING)],
        unique=True,
    )
    db["chat_history"].create_index([("user_id", ASCENDING), ("document_id", ASCENDING), ("updated_at", DESCENDING)])

    # 5. usage_logs
    db["usage_logs"].create_index([("user_id", ASCENDING)])
    db["usage_logs"].create_index([("created_at", DESCENDING)])

    # 6. refresh_tokens
    db["refresh_tokens"].create_index([("user_id", ASCENDING)])
    db["refresh_tokens"].create_index([("token_hash", ASCENDING)], unique=True)
    db["refresh_tokens"].create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)

    # revoked_tokens (access token invalidation on logout)
    db["revoked_tokens"].create_index([("jti", ASCENDING)], unique=True)
    db["revoked_tokens"].create_index([("expires_at", ASCENDING)], expireAfterSeconds=0)

    # document_chunks (RAG vector embeddings)
    db["document_chunks"].create_index([("user_id", ASCENDING), ("document_id", ASCENDING)])
    db["document_chunks"].create_index(
        [("user_id", ASCENDING), ("document_id", ASCENDING), ("chunk_index", ASCENDING)],
        unique=True,
    )


# Keep backward-compatible alias for tests/imports
ensure_indexes = ensure_collections_and_indexes


def parse_object_id(id_str: str, label: str = "resource") -> ObjectId:
    """Safely parse a MongoDB ObjectId string."""
    if not ObjectId.is_valid(id_str):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {label} identifier.",
        )
    return ObjectId(id_str)


def serialize_value(value: Any) -> Any:
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, list):
        return [serialize_value(v) for v in value]
    if isinstance(value, dict):
        return {k: serialize_value(v) for k, v in value.items()}
    return value


def serialize_doc(doc: Optional[dict[str, Any]]) -> Optional[dict[str, Any]]:
    """Convert MongoDB _id and nested ObjectIds to strings for JSON responses."""
    if doc is None:
        return None
    converted = serialize_value(doc)
    if "_id" in converted:
        converted["id"] = converted.pop("_id")
    return converted
