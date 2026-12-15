import logging
import math
from datetime import datetime, timezone
from typing import Optional

from pymongo.database import Database

from app.rag.chunking.text_chunker import TextChunk
from app.services.ai.provider import AIProviderClient

logger = logging.getLogger("docpoint.rag.vector_store")


def _cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    dot = sum(a * b for a, b in zip(vec_a, vec_b))
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def index_document_chunks(
    db: Database,
    user_id: str,
    document_id: str,
    chunks: list[TextChunk],
    ai_client: AIProviderClient,
) -> int:
    """Embed and store document chunks in MongoDB document_chunks collection."""
    if not chunks:
        return 0

    texts = [c.text for c in chunks]
    embeddings = ai_client.embed_texts(texts)
    if len(embeddings) != len(chunks):
        return 0

    now = datetime.now(timezone.utc)
    db["document_chunks"].delete_many({"user_id": user_id, "document_id": document_id})
    records = [
        {
            "user_id": user_id,
            "document_id": document_id,
            "chunk_index": chunk.chunk_index,
            "reference": chunk.reference,
            "text": chunk.text,
            "embedding": embeddings[idx],
            "embedding_model": ai_client.embedding_model,
            "created_at": now,
        }
        for idx, chunk in enumerate(chunks)
    ]
    if records:
        db["document_chunks"].insert_many(records)
    return len(records)


def vector_search_chunks(
    db: Database,
    user_id: str,
    document_id: str,
    query: str,
    ai_client: AIProviderClient,
    top_k: int = 5,
) -> Optional[list[TextChunk]]:
    """Retrieve top-K chunks via cosine similarity over stored MongoDB embeddings."""
    stored = list(
        db["document_chunks"]
        .find({"user_id": user_id, "document_id": document_id})
        .sort("chunk_index", 1)
    )
    if not stored:
        return None

    try:
        query_vecs = ai_client.embed_texts([query])
        if not query_vecs:
            return None
        query_vec = query_vecs[0]
    except Exception as exc:
        logger.warning("Query embedding failed, falling back to TF-IDF: %s", type(exc).__name__)
        return None

    scored: list[tuple[float, dict]] = []
    for item in stored:
        emb = item.get("embedding")
        if not emb:
            continue
        sim = _cosine_similarity(query_vec, emb)
        scored.append((sim, item))

    if not scored:
        return None

    scored.sort(key=lambda x: -x[0])
    return [
        TextChunk(
            chunk_index=item["chunk_index"],
            reference=item["reference"],
            text=item["text"],
            estimated_tokens=max(1, len(item["text"]) // 4),
        )
        for _, item in scored[:top_k]
    ]
