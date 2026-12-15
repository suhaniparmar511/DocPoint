from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.api.dependencies.auth import get_current_user
from app.database.mongodb import get_database, parse_object_id, serialize_doc
from app.schemas.document import HistoryItemResponse

router = APIRouter(prefix="/history", tags=["Analysis History"])


@router.get("", response_model=list[HistoryItemResponse])
def get_history(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    analyses = list(
        db["analyses"]
        .find({"user_id": current_user["id"]})
        .sort("created_at", -1)
    )
    items: list[HistoryItemResponse] = []
    for analysis in analyses:
        a_doc = serialize_doc(analysis)
        doc_oid = parse_object_id(a_doc["document_id"], label="document")
        doc_meta = db["documents"].find_one({"_id": doc_oid, "user_id": current_user["id"]})
        if not doc_meta:
            continue
        items.append(
            HistoryItemResponse(
                analysis_id=a_doc["id"],
                document_id=a_doc["document_id"],
                original_filename=doc_meta["original_filename"],
                file_type=doc_meta["file_type"],
                file_size=doc_meta["file_size"],
                quick_summary=a_doc.get("quick_summary", ""),
                created_at=a_doc.get("created_at"),
            )
        )
    return items


@router.delete("/{analysis_id}", status_code=status.HTTP_200_OK)
def delete_history_item(
    analysis_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_database),
):
    oid = parse_object_id(analysis_id, label="analysis")
    analysis = db["analyses"].find_one({"_id": oid})
    if not analysis:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis record not found.",
        )
    if str(analysis.get("user_id")) != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to delete this analysis.",
        )
    db["analyses"].delete_one({"_id": oid, "user_id": current_user["id"]})
    return {"message": "Analysis deleted from history."}
