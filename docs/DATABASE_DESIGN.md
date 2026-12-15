# Database Design

> Outline only (Phase 1 – Scaffolding).

## 1. Database Engine
- MongoDB Atlas (document-oriented collections).

## 2. Planned Collections
- `users`: Account credentials, profile, preferences, timestamps.
- `documents`: File metadata, storage path, processing status, owner reference.
- `document_chunks`: Chunk metadata and vector store references.
- `conversations` / `messages`: Chat sessions, user prompts, AI responses, citations.
- `summaries` / `study_materials`: Generated summaries, notes, and study artifacts.

## 3. Indexing & Relationships (Planned)
- User-scoped queries, document status indexes, and TTL/archival policies.
