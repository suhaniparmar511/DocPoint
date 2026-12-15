import math
import re
from dataclasses import dataclass
from typing import Iterable

from app.processors.document_extractor import ExtractedSection


@dataclass
class TextChunk:
    chunk_index: int
    reference: str
    text: str
    estimated_tokens: int


def estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


def normalize_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def chunk_sections(
    sections: Iterable[ExtractedSection],
    max_tokens_per_chunk: int = 2500,
    overlap_chars: int = 250,
) -> list[TextChunk]:
    """Split extracted sections into token-aware chunks while preserving source references."""
    max_chars = max_tokens_per_chunk * 4
    chunks: list[TextChunk] = []
    chunk_idx = 0

    for section in sections:
        clean = normalize_text(section.text)
        if not clean:
            continue

        if len(clean) <= max_chars:
            chunks.append(
                TextChunk(
                    chunk_index=chunk_idx,
                    reference=section.reference,
                    text=clean,
                    estimated_tokens=estimate_tokens(clean),
                )
            )
            chunk_idx += 1
            continue

        start = 0
        while start < len(clean):
            end = min(len(clean), start + max_chars)
            piece = clean[start:end].strip()
            if piece:
                chunks.append(
                    TextChunk(
                        chunk_index=chunk_idx,
                        reference=section.reference,
                        text=piece,
                        estimated_tokens=estimate_tokens(piece),
                    )
                )
                chunk_idx += 1
            if end >= len(clean):
                break
            start = max(0, end - overlap_chars)

    return chunks


def _tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]{2,}", text.lower())


def retrieve_relevant_chunks(
    query: str, chunks: list[TextChunk], top_k: int = 5
) -> list[TextChunk]:
    """Retrieve the most relevant document chunks using TF-IDF-style scoring."""
    if len(chunks) <= top_k:
        return chunks

    query_terms = _tokenize(query)
    if not query_terms:
        return chunks[:top_k]

    doc_freq: dict[str, int] = {}
    chunk_tokens: list[list[str]] = []
    for ch in chunks:
        toks = _tokenize(ch.text + " " + ch.reference)
        chunk_tokens.append(toks)
        for t in set(toks):
            doc_freq[t] = doc_freq.get(t, 0) + 1

    n_docs = len(chunks)
    scored: list[tuple[float, int, TextChunk]] = []
    for idx, ch in enumerate(chunks):
        toks = chunk_tokens[idx]
        if not toks:
            continue
        tf_counts: dict[str, int] = {}
        for t in toks:
            tf_counts[t] = tf_counts.get(t, 0) + 1
        score = 0.0
        for qt in query_terms:
            if qt in tf_counts:
                tf = 1.0 + math.log(tf_counts[qt])
                idf = math.log(1.0 + n_docs / (1.0 + doc_freq.get(qt, 0)))
                score += tf * idf
        scored.append((score, idx, ch))

    scored.sort(key=lambda item: (-item[0], item[1]))
    top = [item[2] for item in scored[:top_k] if item[0] > 0]
    return top if top else chunks[:top_k]
