import hashlib
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.api.dependencies.auth import bearer_scheme, get_current_user
from app.config.settings import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.database.mongodb import get_database, parse_object_id, serialize_doc
from app.middleware.rate_limit import rate_limit
from app.schemas.auth import (
    AuthResponse,
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserPublic,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def _to_user_public(doc: dict[str, Any]) -> UserPublic:
    return UserPublic(
        id=doc["id"],
        full_name=doc["full_name"],
        email=doc["email"],
        profile_image=doc.get("profile_image"),
        is_active=doc.get("is_active", True),
        created_at=doc.get("created_at"),
    )


def _issue_auth_response(user_doc: dict[str, Any], db: Database) -> AuthResponse:
    settings = get_settings()
    access_token = create_access_token(
        subject=user_doc["id"],
        extra_claims={"email": user_doc["email"]},
    )
    refresh_token = create_refresh_token(subject=user_doc["id"])

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    db["refresh_tokens"].insert_one(
        {
            "user_id": user_doc["id"],
            "token_hash": _hash_token(refresh_token),
            "expires_at": expires_at,
            "revoked_at": None,
            "created_at": now,
        }
    )

    return AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=_to_user_public(user_doc),
    )


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(max_requests=15, window_seconds=60, scope="auth_register"))],
)
def register(payload: RegisterRequest, db: Database = Depends(get_database)):
    normalized_email = payload.email.strip().lower()
    if db["users"].find_one({"email": normalized_email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = datetime.now(timezone.utc)
    user_record = {
        "full_name": payload.full_name.strip(),
        "email": normalized_email,
        "hashed_password": hash_password(payload.password),
        "profile_image": None,
        "created_at": now,
        "updated_at": now,
        "is_active": True,
    }
    try:
        result = db["users"].insert_one(user_record)
    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    created = db["users"].find_one({"_id": result.inserted_id})
    serialized = serialize_doc(created)
    serialized.pop("hashed_password", None)
    return _issue_auth_response(serialized, db)


@router.post(
    "/login",
    response_model=AuthResponse,
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60, scope="auth_login"))],
)
def login(payload: LoginRequest, db: Database = Depends(get_database)):
    normalized_email = payload.email.strip().lower()
    user_doc = db["users"].find_one({"email": normalized_email})
    if not user_doc or not verify_password(payload.password, user_doc.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is disabled.",
        )

    serialized = serialize_doc(user_doc)
    serialized.pop("hashed_password", None)
    return _issue_auth_response(serialized, db)


@router.post(
    "/refresh",
    response_model=AuthResponse,
    dependencies=[Depends(rate_limit(max_requests=30, window_seconds=60, scope="auth_refresh"))],
)
def refresh_token(payload: RefreshRequest, db: Database = Depends(get_database)):
    decoded = decode_token(payload.refresh_token)
    if not decoded or decoded.get("typ") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    token_hash = _hash_token(payload.refresh_token)
    stored = db["refresh_tokens"].find_one({"token_hash": token_hash})
    if not stored or stored.get("revoked_at") is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has been revoked.",
        )

    # Rotate refresh token
    db["refresh_tokens"].update_one(
        {"_id": stored["_id"]},
        {"$set": {"revoked_at": datetime.now(timezone.utc)}},
    )

    user_id = decoded.get("sub")
    oid = parse_object_id(user_id or "", label="user")
    user_doc = db["users"].find_one({"_id": oid})
    if not user_doc or not user_doc.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive.",
        )

    serialized = serialize_doc(user_doc)
    serialized.pop("hashed_password", None)
    return _issue_auth_response(serialized, db)


@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Database = Depends(get_database),
):
    now = datetime.now(timezone.utc)
    if credentials and credentials.credentials:
        decoded = decode_token(credentials.credentials)
        if decoded:
            if decoded.get("jti"):
                exp_ts = decoded.get("exp")
                expires_at = (
                    datetime.fromtimestamp(exp_ts, tz=timezone.utc)
                    if exp_ts
                    else now
                )
                db["revoked_tokens"].update_one(
                    {"jti": decoded["jti"]},
                    {"$set": {"jti": decoded["jti"], "expires_at": expires_at}},
                    upsert=True,
                )
            if decoded.get("sub"):
                db["refresh_tokens"].update_many(
                    {"user_id": decoded["sub"], "revoked_at": None},
                    {"$set": {"revoked_at": now}},
                )
    return {"message": "Signed out successfully."}


@router.get("/me", response_model=UserPublic)
def get_me(current_user: dict[str, Any] = Depends(get_current_user)):
    return _to_user_public(current_user)


@router.patch("/me", response_model=UserPublic)
def update_me(
    payload: UpdateProfileRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    oid = parse_object_id(current_user["id"], label="user")
    updates: dict[str, Any] = {
        "full_name": payload.full_name.strip(),
        "updated_at": datetime.now(timezone.utc),
    }
    if payload.email:
        new_email = payload.email.strip().lower()
        existing = db["users"].find_one({"email": new_email, "_id": {"$ne": oid}})
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already in use.",
            )
        updates["email"] = new_email

    db["users"].update_one({"_id": oid}, {"$set": updates})
    updated = serialize_doc(db["users"].find_one({"_id": oid}))
    updated.pop("hashed_password", None)
    return _to_user_public(updated)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    oid = parse_object_id(current_user["id"], label="user")
    user_doc = db["users"].find_one({"_id": oid})
    if not user_doc or not verify_password(payload.current_password, user_doc.get("hashed_password", "")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    db["users"].update_one(
        {"_id": oid},
        {
            "$set": {
                "hashed_password": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )
    return {"message": "Password updated successfully."}
