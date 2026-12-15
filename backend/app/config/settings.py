import logging
from functools import lru_cache
from pathlib import Path
from typing import List
from urllib.parse import quote_plus, unquote, urlparse, urlunparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

logger = logging.getLogger("docpoint.config")

BACKEND_ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = BACKEND_ROOT / ".env"

DEPRECATED_GEMINI_MODELS = {"gemini-2.5-flash", "gemini-1.5-flash", "gemini-pro"}
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"


def encode_mongodb_uri(uri: str) -> str:
    """Safely percent-encode username and password in a MongoDB URI if needed."""
    if not uri or "://" not in uri:
        return uri
    parsed = urlparse(uri)
    if parsed.username is None and parsed.password is None:
        return uri
    user = quote_plus(unquote(parsed.username or ""))
    password = quote_plus(unquote(parsed.password or ""))
    host_part = parsed.hostname or ""
    if parsed.port:
        host_part = f"{host_part}:{parsed.port}"
    netloc = f"{user}:{password}@{host_part}" if password else f"{user}@{host_part}"
    return urlunparse(parsed._replace(netloc=netloc))


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # MongoDB Atlas
    MONGODB_URI: str = Field(default="")
    DATABASE_NAME: str = Field(default="docpoint")

    # Authentication & JWT
    JWT_SECRET_KEY: str = Field(default="dev-insecure-change-me-in-production-env")
    JWT_ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30, ge=5, le=1440)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7, ge=1, le=90)

    # AI Provider
    AI_PROVIDER: str = Field(default="gemini")
    GEMINI_API_KEY: str = Field(default="")
    GEMINI_MODEL: str = Field(default="")
    GEMINI_EMBEDDING_MODEL: str = Field(default="gemini-embedding-001")
    OPENAI_API_KEY: str = Field(default="")
    OPENAI_MODEL: str = Field(default="gpt-4o-mini")
    AI_MODEL: str = Field(default="")
    AI_TIMEOUT_SECONDS: int = Field(default=60, ge=10, le=300)

    # Storage
    STORAGE_PROVIDER: str = Field(default="local")
    UPLOAD_DIRECTORY: str = Field(default="uploads")
    MAX_FILE_SIZE_MB: int = Field(default=25, ge=1, le=100)

    # CORS
    CORS_ORIGINS: str = Field(default="http://localhost:5173")

    @field_validator("MONGODB_URI")
    @classmethod
    def validate_mongo_uri(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned or "<ACTUAL_PASSWORD>" in cleaned:
            return ""
        return encode_mongodb_uri(cleaned)

    @property
    def resolved_gemini_model(self) -> str:
        explicit = (self.GEMINI_MODEL or "").strip()
        if explicit:
            return explicit
        legacy = (self.AI_MODEL or "").strip()
        if legacy and legacy not in DEPRECATED_GEMINI_MODELS:
            return legacy
        if legacy in DEPRECATED_GEMINI_MODELS:
            logger.warning(
                "AI_MODEL='%s' is deprecated/unavailable; using '%s'.",
                legacy,
                DEFAULT_GEMINI_MODEL,
            )
        return DEFAULT_GEMINI_MODEL

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def upload_path(self) -> Path:
        path = Path(self.UPLOAD_DIRECTORY)
        if not path.is_absolute():
            path = BACKEND_ROOT / path
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def max_file_size_bytes(self) -> int:
        return self.MAX_FILE_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()
