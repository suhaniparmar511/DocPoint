import json
import logging
from datetime import datetime, timezone
from typing import Any, Optional
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from pymongo.database import Database

from app.api.dependencies.auth import get_current_user
from app.database.mongodb import get_database, parse_object_id, serialize_doc
from app.middleware.rate_limit import rate_limit
from app.processors.document_extractor import extract_document
from app.rag.vector_store.chunk_store import index_document_chunks
from app.schemas.document import (
    AnalysisResponse,
    ChatMessageItem,
    ChatMessageRequest,
    ChatResponse,
    ConversationSummary,
    DocumentResponse,
    DocumentStatusResponse,
)
from app.services.ai.provider import AIConfigurationError, AIProviderClient, AIProviderError
from app.services.chat.rag_chat import answer_document_question
from app.services.storage_service import get_storage, validate_and_store_upload
from app.services.summarization.analyzer import analyze_extracted_document

logger = logging.getLogger("docpoint.documents")

router = APIRouter(prefix="/documents", tags=["Documents & Analysis"])

IN_PROGRESS_STATUSES = {"queued", "extracting", "analyzing", "generating_insights", "saving"}
WELCOME_MESSAGE = (
    "Hello! I've analyzed your document. Ask me anything about its content, "
    "key points, definitions, or findings."
)


def _get_owned_document(
    document_id: str, user_id: str, db: Database
) -> tuple[Any, dict[str, Any]]:
    oid = parse_object_id(document_id, label="document")
    doc = db["documents"].find_one({"_id": oid})
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    if str(doc.get("user_id")) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to access this document.",
        )
    return oid, serialize_doc(doc)


def _to_document_response(doc: dict[str, Any]) -> DocumentResponse:
    status_val = doc["processing_status"]
    default_pct = 100 if status_val == "completed" else (15 if status_val == "uploaded" else 0)
    return DocumentResponse(
        id=doc["id"],
        user_id=str(doc["user_id"]),
        original_filename=doc["original_filename"],
        file_type=doc["file_type"],
        file_size=doc["file_size"],
        processing_status=status_val,
        processing_stage=doc.get("processing_stage") or status_val.replace("_", " ").title(),
        progress_percentage=int(doc.get("progress_percentage", default_pct) or 0),
        total_pages=doc.get("total_pages"),
        total_sheets=doc.get("total_sheets"),
        error_message=doc.get("error_message"),
        created_at=doc.get("created_at"),
        updated_at=doc.get("updated_at"),
    )


def _update_stage(
    db: Database,
    oid: Any,
    processing_status: str,
    processing_stage: str,
    progress_percentage: int,
    extra: Optional[dict[str, Any]] = None,
) -> None:
    fields: dict[str, Any] = {
        "processing_status": processing_status,
        "processing_stage": processing_stage,
        "progress_percentage": progress_percentage,
        "error_message": None,
        "updated_at": datetime.now(timezone.utc),
    }
    if extra:
        fields.update(extra)
    db["documents"].update_one({"_id": oid}, {"$set": fields})


def _mark_failed(db: Database, oid: Any, message: str) -> None:
    db["documents"].update_one(
        {"_id": oid},
        {
            "$set": {
                "processing_status": "failed",
                "processing_stage": "Analysis failed",
                "error_message": message[:500],
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )


def _run_analysis_core(document_id: str, user_id: str, db: Database) -> dict[str, Any] | None:
    oid = parse_object_id(document_id, label="document")
    doc = db["documents"].find_one({"_id": oid, "user_id": user_id})
    if not doc:
        return None

    storage = get_storage()
    file_path = storage.resolve(doc["storage_key"])

    try:
        # Stage 2: Extracting document content
        _update_stage(db, oid, "extracting", "Extracting document content", 35)
        extracted = extract_document(file_path, doc["file_type"])

        # Stage 3: Processing and analyzing content
        _update_stage(
            db,
            oid,
            "analyzing",
            "Processing and analyzing content",
            55,
            {"total_pages": extracted.total_pages, "total_sheets": extracted.total_sheets},
        )
        analysis_payload, chunks = analyze_extracted_document(
            extracted, filename=doc["original_filename"]
        )

        # Stage 4: Generating insights (vector chunk indexing)
        _update_stage(db, oid, "generating_insights", "Generating insights", 80)
        try:
            ai_client = AIProviderClient()
            indexed_count = index_document_chunks(db, user_id, document_id, chunks, ai_client)
            analysis_payload["processing_metadata"]["vector_chunks_indexed"] = indexed_count
        except Exception as emb_exc:
            logger.warning(
                "Vector indexing skipped for doc %s: %s",
                document_id,
                type(emb_exc).__name__,
            )
            analysis_payload["processing_metadata"]["vector_chunks_indexed"] = 0

        # Stage 5: Saving analysis
        _update_stage(db, oid, "saving", "Saving analysis", 92)
        now = datetime.now(timezone.utc)
        analysis_record = {
            "user_id": user_id,
            "document_id": document_id,
            "document_title": analysis_payload["document_title"],
            "detected_document_type": analysis_payload["detected_document_type"],
            "quick_summary": analysis_payload["quick_summary"],
            "detailed_summary": analysis_payload["detailed_summary"],
            "key_points": analysis_payload["key_points"],
            "main_topics": analysis_payload["main_topics"],
            "important_definitions": analysis_payload["important_definitions"],
            "important_facts_and_figures": analysis_payload["important_facts_and_figures"],
            "findings": analysis_payload["findings"],
            "action_items": analysis_payload["action_items"],
            "important_qna": analysis_payload["important_qna"],
            "keywords": analysis_payload["keywords"],
            "source_references": analysis_payload["source_references"],
            "limitations": analysis_payload["limitations"],
            "spreadsheet_insights": analysis_payload.get("spreadsheet_insights"),
            "processing_metadata": analysis_payload["processing_metadata"],
            "updated_at": now,
        }

        db["analyses"].update_one(
            {"user_id": user_id, "document_id": document_id},
            {"$set": analysis_record, "$setOnInsert": {"created_at": now}},
            upsert=True,
        )

        saved_analysis = serialize_doc(
            db["analyses"].find_one({"user_id": user_id, "document_id": document_id})
        )

        meta = analysis_payload["processing_metadata"]
        db["usage_logs"].insert_one(
            {
                "user_id": user_id,
                "document_id": document_id,
                "operation": "analyze",
                "token_usage": meta.get("token_usage", {}),
                "processing_time": meta.get("processing_time_seconds", 0),
                "created_at": now,
            }
        )

        # Stage 6: Analysis completed
        _update_stage(db, oid, "completed", "Analysis completed", 100)
        return saved_analysis
    except (AIConfigurationError, AIProviderError, HTTPException) as exc:
        _mark_failed(db, oid, str(exc.detail))
        raise
    except Exception as exc:
        _mark_failed(db, oid, str(exc))
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Document processing failed: {exc}",
        )


def _run_analysis_background_task(document_id: str, user_id: str, db: Database) -> None:
    """Background worker wrapper: never lets an unhandled exception escape."""
    try:
        _run_analysis_core(document_id, user_id, db)
    except HTTPException as exc:
        logger.warning(
            "Background analysis failed for doc %s: %s",
            document_id,
            exc.detail,
        )
    except Exception as exc:
        logger.exception("Unexpected background analysis error for doc %s: %s", document_id, type(exc).__name__)
        try:
            oid = parse_object_id(document_id, label="document")
            _mark_failed(db, oid, "Unexpected error while analyzing document. Please retry.")
        except Exception:
            pass


def _create_conversation_record(
    db: Database, user_id: str, document_id: str, conversation_id: Optional[str] = None
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    conv_id = conversation_id or f"conv-{uuid4().hex[:12]}"
    welcome_msg = {
        "id": f"w-{uuid4().hex[:10]}",
        "user_id": user_id,
        "document_id": document_id,
        "conversation_id": conv_id,
        "role": "assistant",
        "content": WELCOME_MESSAGE,
        "references": [],
        "created_at": now,
    }
    record = {
        "user_id": user_id,
        "document_id": document_id,
        "conversation_id": conv_id,
        "title": "New Chat",
        "messages": [welcome_msg],
        "created_at": now,
        "updated_at": now,
    }
    db["chat_history"].insert_one(record)
    return record


def _normalize_legacy_chat_record(db: Database, record: dict[str, Any]) -> dict[str, Any]:
    """Ensure legacy chat_history documents without conversation_id work seamlessly."""
    if not record.get("conversation_id"):
        conv_id = "default"
        db["chat_history"].update_one(
            {"_id": record["_id"]},
            {"$set": {"conversation_id": conv_id, "title": record.get("title") or "Initial Chat"}},
        )
        record["conversation_id"] = conv_id
        record["title"] = record.get("title") or "Initial Chat"
    return record


@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    stored = await validate_and_store_upload(file, current_user["id"])
    now = datetime.now(timezone.utc)
    doc_record = {
        "user_id": current_user["id"],
        "original_filename": stored["original_filename"],
        "stored_filename": stored["stored_filename"],
        "file_type": stored["file_type"],
        "file_size": stored["file_size"],
        "storage_key": stored["storage_key"],
        "processing_status": "uploaded",
        "processing_stage": "Uploading document",
        "progress_percentage": 15,
        "total_pages": None,
        "total_sheets": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    res = db["documents"].insert_one(doc_record)
    created = serialize_doc(db["documents"].find_one({"_id": res.inserted_id}))
    return _to_document_response(created)


@router.get("", response_model=list[DocumentResponse])
def list_documents(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    cursor = db["documents"].find({"user_id": current_user["id"]}).sort("created_at", -1)
    return [_to_document_response(serialize_doc(d)) for d in cursor]


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _, doc = _get_owned_document(document_id, current_user["id"], db)
    return _to_document_response(doc)


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
def delete_document(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    oid, doc = _get_owned_document(document_id, current_user["id"], db)
    storage = get_storage()
    storage.delete(doc.get("storage_key", ""))

    db["documents"].delete_one({"_id": oid, "user_id": current_user["id"]})
    db["analyses"].delete_many({"document_id": document_id, "user_id": current_user["id"]})
    db["chat_history"].delete_many({"document_id": document_id, "user_id": current_user["id"]})
    db["document_chunks"].delete_many({"document_id": document_id, "user_id": current_user["id"]})
    db["usage_logs"].delete_many({"document_id": document_id, "user_id": current_user["id"]})
    return {"message": "Document and associated records deleted."}


@router.post(
    "/{document_id}/analyze",
    dependencies=[Depends(rate_limit(max_requests=25, window_seconds=60, scope="ai_analyze"))],
)
def analyze_document(
    document_id: str,
    background_tasks: BackgroundTasks,
    background: bool = Query(default=True),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    oid, doc = _get_owned_document(document_id, current_user["id"], db)
    if doc.get("processing_status") in IN_PROGRESS_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Document analysis is already in progress.",
        )

    if background:
        _update_stage(db, oid, "queued", "Extracting document content", 20)
        background_tasks.add_task(
            _run_analysis_background_task, document_id, current_user["id"], db
        )
        return {
            "document_id": document_id,
            "processing_status": "queued",
            "processing_stage": "Extracting document content",
            "progress_percentage": 20,
            "message": "Document analysis started.",
        }

    saved = _run_analysis_core(document_id, current_user["id"], db)
    return saved


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
def get_document_status(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _, doc = _get_owned_document(document_id, current_user["id"], db)
    status_val = doc["processing_status"]
    default_pct = 100 if status_val == "completed" else (15 if status_val == "uploaded" else 0)
    return DocumentStatusResponse(
        document_id=doc["id"],
        processing_status=status_val,
        processing_stage=doc.get("processing_stage") or status_val.replace("_", " ").title(),
        progress_percentage=int(doc.get("progress_percentage", default_pct) or 0),
        error_message=doc.get("error_message"),
        total_pages=doc.get("total_pages"),
        total_sheets=doc.get("total_sheets"),
        updated_at=doc.get("updated_at"),
    )


@router.get("/{document_id}/analysis", response_model=AnalysisResponse)
def get_document_analysis(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _get_owned_document(document_id, current_user["id"], db)
    analysis = db["analyses"].find_one(
        {"document_id": document_id, "user_id": current_user["id"]}
    )
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis has not been generated for this document yet.",
        )
    return AnalysisResponse(**serialize_doc(analysis))


@router.post("/{document_id}/chat/conversations", response_model=ChatResponse, status_code=status.HTTP_201_CREATED)
def create_chat_conversation(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _get_owned_document(document_id, current_user["id"], db)
    created = _create_conversation_record(db, current_user["id"], document_id)
    msgs = [ChatMessageItem(**m) for m in created["messages"]]
    return ChatResponse(
        document_id=document_id,
        conversation_id=created["conversation_id"],
        messages=msgs,
    )


@router.get("/{document_id}/chat/conversations", response_model=list[ConversationSummary])
def list_chat_conversations(
    document_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _get_owned_document(document_id, current_user["id"], db)
    cursor = db["chat_history"].find(
        {"document_id": document_id, "user_id": current_user["id"]}
    ).sort("updated_at", -1)

    summaries: list[ConversationSummary] = []
    for raw in cursor:
        rec = _normalize_legacy_chat_record(db, raw)
        msgs = rec.get("messages", [])
        first_user_msg = next((m.get("content", "") for m in msgs if m.get("role") == "user"), "")
        title = rec.get("title") or "New Chat"
        if first_user_msg:
            title = first_user_msg[:44] + ("..." if len(first_user_msg) > 44 else "")
        summaries.append(
            ConversationSummary(
                conversation_id=rec["conversation_id"],
                document_id=document_id,
                title=title,
                message_count=len(msgs),
                created_at=rec.get("created_at"),
                updated_at=rec.get("updated_at"),
            )
        )
    return summaries


@router.get("/{document_id}/chat", response_model=ChatResponse)
def get_document_chat(
    document_id: str,
    conversation_id: Optional[str] = Query(default=None),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _get_owned_document(document_id, current_user["id"], db)

    if conversation_id:
        history = db["chat_history"].find_one(
            {
                "document_id": document_id,
                "user_id": current_user["id"],
                "conversation_id": conversation_id,
            }
        )
        if not history:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found.",
            )
    else:
        history = (
            db["chat_history"]
            .find({"document_id": document_id, "user_id": current_user["id"]})
            .sort("updated_at", -1)
            .limit(1)
        )
        history = next(history, None)
        if not history:
            history = _create_conversation_record(db, current_user["id"], document_id)

    history = _normalize_legacy_chat_record(db, history)
    msgs = [
        ChatMessageItem(**{**m, "conversation_id": m.get("conversation_id") or history["conversation_id"]})
        for m in history.get("messages", [])
    ]
    return ChatResponse(
        document_id=document_id,
        conversation_id=history["conversation_id"],
        messages=msgs,
    )


@router.post(
    "/{document_id}/chat",
    response_model=ChatResponse,
    dependencies=[Depends(rate_limit(max_requests=30, window_seconds=60, scope="ai_chat"))],
)
def chat_with_document(
    document_id: str,
    payload: ChatMessageRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _, doc = _get_owned_document(document_id, current_user["id"], db)
    storage = get_storage()
    file_path = storage.resolve(doc["storage_key"])
    extracted = extract_document(file_path, doc["file_type"])

    conv_id = (payload.conversation_id or "").strip() or None
    if conv_id:
        existing = db["chat_history"].find_one(
            {
                "document_id": document_id,
                "user_id": current_user["id"],
                "conversation_id": conv_id,
            }
        )
        if not existing:
            existing = _create_conversation_record(
                db, current_user["id"], document_id, conversation_id=conv_id
            )
    else:
        cursor = (
            db["chat_history"]
            .find({"document_id": document_id, "user_id": current_user["id"]})
            .sort("updated_at", -1)
            .limit(1)
        )
        existing = next(cursor, None)
        if not existing:
            existing = _create_conversation_record(db, current_user["id"], document_id)
        existing = _normalize_legacy_chat_record(db, existing)
        conv_id = existing["conversation_id"]

    prior_messages = existing.get("messages", [])
    rag_result = answer_document_question(
        question=payload.message.strip(),
        extracted=extracted,
        recent_messages=prior_messages,
        db=db,
        user_id=current_user["id"],
        document_id=document_id,
    )

    now = datetime.now(timezone.utc)
    user_msg = {
        "id": f"u-{uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "document_id": document_id,
        "conversation_id": conv_id,
        "role": "user",
        "content": payload.message.strip(),
        "references": [],
        "created_at": now,
    }
    assistant_msg = {
        "id": f"a-{uuid4().hex[:10]}",
        "user_id": current_user["id"],
        "document_id": document_id,
        "conversation_id": conv_id,
        "role": "assistant",
        "content": rag_result["answer"],
        "references": rag_result["references"],
        "retrieval_mode": rag_result.get("retrieval_mode"),
        "created_at": now,
    }

    updated_messages = [*prior_messages, user_msg, assistant_msg]
    first_user_msg = next((m.get("content", "") for m in updated_messages if m.get("role") == "user"), "")
    title = (
        first_user_msg[:44] + ("..." if len(first_user_msg) > 44 else "")
        if first_user_msg
        else "New Chat"
    )

    db["chat_history"].update_one(
        {
            "document_id": document_id,
            "user_id": current_user["id"],
            "conversation_id": conv_id,
        },
        {
            "$set": {
                "title": title,
                "messages": updated_messages,
                "updated_at": now,
            },
            "$setOnInsert": {"created_at": now},
        },
        upsert=True,
    )

    db["usage_logs"].insert_one(
        {
            "user_id": current_user["id"],
            "document_id": document_id,
            "operation": "chat",
            "token_usage": rag_result.get("token_usage", {}),
            "processing_time": 0,
            "created_at": now,
        }
    )

    return ChatResponse(
        document_id=document_id,
        conversation_id=conv_id,
        messages=[
            ChatMessageItem(**{**m, "conversation_id": m.get("conversation_id") or conv_id})
            for m in updated_messages
        ],
        latest_reply=ChatMessageItem(**assistant_msg),
    )


@router.get("/{document_id}/export")
def export_document_analysis(
    document_id: str,
    format: str = Query(default="markdown", pattern="^(markdown|text|json)$"),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    _, doc = _get_owned_document(document_id, current_user["id"], db)
    analysis = db["analyses"].find_one(
        {"document_id": document_id, "user_id": current_user["id"]}
    )
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis not found for export.",
        )

    serialized = serialize_doc(analysis)
    base_name = doc["original_filename"].rsplit(".", 1)[0]

    if format == "json":
        body = json.dumps(serialized, indent=2, default=str)
        return Response(
            content=body,
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{base_name}_analysis.json"'},
        )

    lines = [
        f"# {serialized.get('document_title') or doc['original_filename']}",
        f"Type: {serialized.get('detected_document_type', doc['file_type'])}",
        "",
        "## Executive Summary",
        serialized.get("quick_summary", ""),
        "",
        "## Detailed Summary",
        serialized.get("detailed_summary", ""),
        "",
        "## Important Key Points",
        *[
            f"- {kp.get('text', '')} ({kp.get('reference', '')})"
            for kp in serialized.get("key_points", [])
        ],
        "",
        "## Main Topics",
        *[
            f"- **{t.get('term', '')}**: {t.get('description', '')} ({t.get('reference', '')})"
            for t in serialized.get("main_topics", [])
        ],
        "",
        "## Important Definitions",
        *[
            f"- **{d.get('term', '')}**: {d.get('definition', '')} ({d.get('reference', '')})"
            for d in serialized.get("important_definitions", [])
        ],
        "",
        "## Important Facts & Figures",
        *[
            f"- **{ff.get('fact', '')}**: {ff.get('value', '')} ({ff.get('reference', '')})"
            for ff in serialized.get("important_facts_and_figures", [])
        ],
        "",
        "## Findings & Conclusions",
        *[
            f"- {f.get('statement', '')} ({f.get('reference', '')})"
            for f in serialized.get("findings", [])
        ],
        "",
        "## Action Items",
        *[
            f"- {a.get('action', '')} (Owner: {a.get('owner', 'Not specified')})"
            for a in serialized.get("action_items", [])
        ],
        "",
        "## Important Q&A",
        *[
            f"- **Q:** {q.get('question', '')}\n  **A:** {q.get('answer', '')}"
            for q in serialized.get("important_qna", [])
        ],
    ]
    text_body = "\n".join(lines)
    ext = "md" if format == "markdown" else "txt"
    mime = "text/markdown" if format == "markdown" else "text/plain"
    return Response(
        content=text_body,
        media_type=mime,
        headers={"Content-Disposition": f'attachment; filename="{base_name}_analysis.{ext}"'},
    )
