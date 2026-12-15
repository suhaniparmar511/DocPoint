from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.database.mongodb import ping_database

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
def health_check():
    db_status = ping_database()
    if not db_status.get("connected"):
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "error",
                "application": "DocPoint",
                "database": "disconnected",
            },
        )
    return {
        "status": "ok",
        "application": "DocPoint",
        "database": "connected",
    }


@router.get("/database")
def database_health_check():
    result = ping_database()
    if not result.get("connected"):
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "unhealthy",
                "database": "disconnected",
                "name": result.get("database"),
            },
        )
    return {
        "status": "healthy",
        "database": "connected",
        "name": result.get("database"),
    }
