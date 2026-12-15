import re
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile, status

from app.config.settings import get_settings

ALLOWED_EXTENSIONS = {"PDF", "DOCX", "DOC", "XLSX", "XLS", "CSV"}


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "document").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:120] or "document"


def validate_file_signature(ext: str, content: bytes) -> None:
    """Validate file magic bytes so browser MIME/extension cannot be spoofed."""
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    if ext == "PDF":
        if not content.lstrip().startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File signature does not match a valid PDF document.",
            )
    elif ext in {"DOCX", "XLSX"}:
        if not (content.startswith(b"PK\x03\x04") or content.startswith(b"PK\x05\x06")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File signature does not match a valid {ext} archive.",
            )
    elif ext in {"DOC", "XLS"}:
        ole_magic = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
        # Some legacy .xls can also be XML/HTML, but standard binary .doc/.xls uses OLE2
        if ext == "DOC" and not content.startswith(ole_magic):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File signature does not match a valid legacy .DOC document.",
            )
        if ext == "XLS" and not (
            content.startswith(ole_magic) or content.lstrip().startswith(b"<")
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File signature does not match a valid .XLS spreadsheet.",
            )
    elif ext == "CSV":
        if b"\x00" in content[:4096]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="CSV file appears to contain binary data.",
            )


class LocalPrivateStorage:
    """Private local filesystem storage abstraction (ready for S3/R2 swap)."""

    def __init__(self, base_dir: Path):
        self.base_dir = base_dir
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def save(self, user_id: str, original_filename: str, content: bytes) -> tuple[str, str]:
        safe_name = sanitize_filename(original_filename)
        stored_filename = f"{uuid4().hex}_{safe_name}"
        storage_key = f"{user_id}/{stored_filename}"
        target = (self.base_dir / storage_key).resolve()
        if not str(target).startswith(str(self.base_dir.resolve())):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid storage path.",
            )
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
        return stored_filename, storage_key

    def resolve(self, storage_key: str) -> Path:
        target = (self.base_dir / storage_key).resolve()
        if not str(target).startswith(str(self.base_dir.resolve())):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied.",
            )
        return target

    def delete(self, storage_key: str) -> None:
        if not storage_key:
            return
        target = self.resolve(storage_key)
        if target.exists() and target.is_file():
            target.unlink()


def get_storage() -> LocalPrivateStorage:
    settings = get_settings()
    return LocalPrivateStorage(settings.upload_path)


async def validate_and_store_upload(
    file: UploadFile, user_id: str
) -> dict[str, str | int]:
    settings = get_settings()
    original_filename = file.filename or "untitled"
    ext = Path(original_filename).suffix.lstrip(".").upper()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file format '.{ext}'. Supported formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
        )

    content = await file.read()
    file_size = len(content)
    if file_size > settings.max_file_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the {settings.MAX_FILE_SIZE_MB} MB limit.",
        )

    validate_file_signature(ext, content)

    storage = get_storage()
    stored_filename, storage_key = storage.save(user_id, original_filename, content)
    return {
        "original_filename": Path(original_filename).name,
        "stored_filename": stored_filename,
        "file_type": ext,
        "file_size": file_size,
        "storage_key": storage_key,
    }
