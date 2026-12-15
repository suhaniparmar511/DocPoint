import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import HTTPException, Request, status

_buckets: dict[str, deque[float]] = defaultdict(deque)
_lock = Lock()


def clear_rate_limits() -> None:
    """Clear rate limit buckets (useful in test suites)."""
    with _lock:
        _buckets.clear()


def rate_limit(max_requests: int = 20, window_seconds: int = 60, scope: str = "default"):
    """FastAPI dependency enforcing per-IP sliding window rate limits."""

    def _dependency(request: Request) -> None:
        client_host = request.client.host if request.client else "unknown"
        key = f"{scope}:{client_host}"
        now = time.monotonic()

        with _lock:
            q = _buckets[key]
            cutoff = now - window_seconds
            while q and q[0] < cutoff:
                q.popleft()

            if len(q) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )
            q.append(now)

    return _dependency
