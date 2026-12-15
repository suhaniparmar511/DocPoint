import io
import json
from unittest.mock import patch

import mongomock
import openpyxl
import pymupdf as fitz
import pytest
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

from app.config.settings import get_settings
from app.database.mongodb import ensure_collections_and_indexes, set_database_override
from app.middleware.rate_limit import clear_rate_limits
from app.processors.document_extractor import extract_document
from app.services.ai.provider import AIProviderClient, AIProviderError
from main import create_app


@pytest.fixture()
def test_env(tmp_path, monkeypatch):
    monkeypatch.setenv("UPLOAD_DIRECTORY", str(tmp_path / "private_uploads"))
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret-key-at-least-32-chars-long")
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_MODEL", "gemini-3.5-flash-lite")
    monkeypatch.setenv("GEMINI_API_KEY", "test-fake-key-for-unit-tests")
    get_settings.cache_clear()
    clear_rate_limits()

    mock_client = mongomock.MongoClient()
    mock_db = mock_client["docpoint_test"]
    ensure_collections_and_indexes(mock_db)
    set_database_override(mock_db)

    app = create_app()
    with TestClient(app) as client:
        yield client, mock_db, tmp_path

    set_database_override(None)
    get_settings.cache_clear()


def _make_pdf_bytes(pages: list[str] | None = None) -> bytes:
    pages = pages or ["DocPoint quarterly revenue rose 24 percent."]
    doc = fitz.open()
    for text in pages:
        page = doc.new_page()
        if text:
            page.insert_text((72, 72), text)
    return doc.tobytes()


def _make_docx_bytes(heading: str = "Executive Overview", body: str = "DocPoint simplifies reading.") -> bytes:
    doc = DocxDocument()
    doc.add_heading(heading, level=1)
    doc.add_paragraph(body)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _make_multisheet_xlsx_bytes() -> bytes:
    wb = openpyxl.Workbook()
    ws1 = wb.active
    ws1.title = "Revenue"
    ws1.append(["Region", "Sales", "Units"])
    ws1.append(["North", 1200, 10])
    ws1.append(["South", 1800, 15])
    ws1.append(["East", 2400, 20])
    ws2 = wb.create_sheet("Expenses")
    ws2.append(["Category", "Cost"])
    ws2.append(["Cloud", 450])
    ws2.append(["Support", 300])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _register_and_login(client: TestClient, email: str, name: str = "Test User") -> str:
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        },
    )
    assert res.status_code == 201, res.text
    return res.json()["access_token"]


def _mock_ai_json(title: str = "Q4 Report"):
    return {
        "document_title": title,
        "detected_document_type": "Business Report",
        "quick_summary": "Q4 growth reached 28% across EMEA.",
        "detailed_summary": "EMEA operations led Q4 performance with 28% year-over-year expansion.",
        "key_points": [{"text": "28% Q4 growth in EMEA", "reference": "Page 1"}],
        "main_topics": [{"term": "EMEA Growth", "description": "Regional performance", "reference": "Page 1"}],
        "important_definitions": [{"term": "EMEA", "definition": "Europe, Middle East, and Africa", "reference": "Page 1"}],
        "important_facts_and_figures": [{"fact": "EMEA Growth", "value": "28%", "reference": "Page 1"}],
        "findings": [{"statement": "Growth was 28% in Q4.", "reference": "Page 1"}],
        "action_items": [{"action": "Expand Q1 EMEA budget", "owner": "Finance", "reference": "Page 1"}],
        "important_qna": [{"question": "What was EMEA growth?", "answer": "28% in Q4.", "reference": "Page 1"}],
        "keywords": ["EMEA", "Q4", "Growth"],
        "source_references": ["Page 1"],
        "limitations": [],
    }


def test_health_and_database_connection(test_env):
    client, _, _ = test_env
    r1 = client.get("/api/health")
    assert r1.status_code == 200
    assert r1.json()["status"] == "ok"
    assert r1.json()["database"] == "connected"

    r2 = client.get("/api/health/database")
    assert r2.status_code == 200
    assert r2.json()["database"] == "connected"


def test_auth_register_login_duplicate_and_invalid_credentials(test_env):
    client, _, _ = test_env
    token = _register_and_login(client, "suhani@example.com", "Suhani Parmar")
    assert token

    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Dup",
            "email": "suhani@example.com",
            "password": "StrongPassword123",
            "confirm_password": "StrongPassword123",
        },
    )
    assert dup.status_code == 409

    bad = client.post(
        "/api/auth/login",
        json={"email": "suhani@example.com", "password": "WrongPassword"},
    )
    assert bad.status_code == 401


def test_extractors_multipage_pdf_docx_multisheet_xlsx_csv_and_failures(tmp_path):
    # 1 & 2: Multi-page PDF
    pdf_path = tmp_path / "multi.pdf"
    pdf_path.write_bytes(_make_pdf_bytes(["Page one executive summary.", "Page two financial appendix."]))
    pdf_ext = extract_document(pdf_path, "PDF")
    assert pdf_ext.total_pages == 2
    assert "[Page 1]" in pdf_ext.full_text and "[Page 2]" in pdf_ext.full_text

    # 3: DOCX
    docx_path = tmp_path / "sample.docx"
    docx_path.write_bytes(_make_docx_bytes("Introduction", "AI summaries save hours."))
    docx_ext = extract_document(docx_path, "DOCX")
    assert "AI summaries save hours." in docx_ext.full_text

    # 4: Multi-sheet Excel
    xlsx_path = tmp_path / "multi.xlsx"
    xlsx_path.write_bytes(_make_multisheet_xlsx_bytes())
    xlsx_ext = extract_document(xlsx_path, "XLSX")
    assert xlsx_ext.total_sheets == 2
    assert xlsx_ext.spreadsheet_insights["sheets"][0]["numeric_stats"][0]["total"] == 5400.0
    assert len(xlsx_ext.spreadsheet_insights["sheets"][0]["correlations"]) >= 1

    # 5: CSV with duplicates & missing values
    csv_path = tmp_path / "sample.csv"
    csv_path.write_text("Category,Amount\nA,100\nA,100\nB,\n", encoding="utf-8")
    csv_ext = extract_document(csv_path, "CSV")
    assert csv_ext.spreadsheet_insights["sheets"][0]["total_rows"] == 3
    assert csv_ext.spreadsheet_insights["sheets"][0]["duplicate_rows"] == 1
    assert csv_ext.spreadsheet_insights["sheets"][0]["total_missing_values"] == 1

    # 7: Scanned / empty PDF without OCR
    empty_pdf = tmp_path / "empty.pdf"
    empty_pdf.write_bytes(_make_pdf_bytes([""]))
    with patch("app.processors.document_extractor._try_ocr_page", return_value=""):
        with pytest.raises(ValueError, match="No readable text"):
            extract_document(empty_pdf, "PDF")


def test_large_document_chunking_and_hierarchical_analysis(test_env):
    client, _, _ = test_env
    token = _register_and_login(client, "large@example.com", "Large Doc User")

    # 8: Very large multi-page PDF (>3 chunks)
    big_pages = [("Large section content " * 450) + f" marker_{i}" for i in range(6)]
    up = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("large.pdf", _make_pdf_bytes(big_pages), "application/pdf")},
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    chunk_digest = {"reference": "Page 1", "summary": "Digest", "key_facts": ["Fact"], "definitions": [], "action_items": []}
    final_json = _mock_ai_json("Large Report")

    def fake_gen_json(self, sys_p, usr_p):
        if "Analyze this excerpt" in usr_p:
            return chunk_digest, {"total_tokens": 30}
        return final_json, {"total_tokens": 100}

    with patch.object(AIProviderClient, "generate_json", fake_gen_json), \
         patch.object(AIProviderClient, "embed_texts", return_value=[[0.1, 0.2, 0.3]] * 6):
        res = client.post(
            f"/api/documents/{doc_id}/analyze?background=false",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert res.status_code == 200
        assert res.json()["processing_metadata"]["chunks_processed"] > 3


def test_gemini_error_classifications_and_malformed_json_repair(test_env):
    client, _, _ = test_env
    token = _register_and_login(client, "errors@example.com", "Error Tester")

    up = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("err.pdf", _make_pdf_bytes(), "application/pdf")},
    )
    doc_id = up.json()["id"]

    # 9: Invalid API key
    with patch.object(AIProviderClient, "_call_gemini", side_effect=Exception("401 API_KEY_INVALID")):
        r = client.post(f"/api/documents/{doc_id}/analyze?background=false", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 502
        assert "Invalid or unauthorized" in r.json()["detail"]

    # 10: Model unavailable (404 NOT_FOUND)
    with patch.object(AIProviderClient, "_call_gemini", side_effect=Exception("404 NOT_FOUND: model not found")):
        r = client.post(f"/api/documents/{doc_id}/analyze?background=false", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 502
        assert "unavailable" in r.json()["detail"]

    # 11: Quota / rate-limit (429)
    with patch.object(AIProviderClient, "_call_gemini", side_effect=Exception("429 RESOURCE_EXHAUSTED quota")), \
         patch("time.sleep"):
        r = client.post(f"/api/documents/{doc_id}/analyze?background=false", headers={"Authorization": f"Bearer {token}"})
        assert r.status_code == 429

    # 12a: Malformed JSON repaired on controlled repair call
    ai = AIProviderClient()
    with patch.object(
        AIProviderClient,
        "generate",
        side_effect=[
            ("```json\n{bad json", {"total_tokens": 10}),
            (json.dumps({"ok": True}), {"total_tokens": 10}),
        ],
    ):
        repaired, _ = ai.generate_json("sys", "usr")
        assert repaired == {"ok": True}

    # 12b: Unrepairable malformed JSON raises AIProviderError
    with patch.object(AIProviderClient, "generate", return_value=("not json at all", {"total_tokens": 5})):
        with pytest.raises(AIProviderError):
            ai.generate_json("sys", "usr")


def test_background_failure_retry_ownership_vector_chat_and_deletion(test_env):
    client, db, _ = test_env
    token_a = _register_and_login(client, "owner@example.com", "Owner A")
    token_b = _register_and_login(client, "other@example.com", "Other B")

    # 6: Empty/corrupted PDF upload rejected by signature check
    bad_pdf = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("corrupt.pdf", b"not a pdf", "application/pdf")},
    )
    assert bad_pdf.status_code == 400

    # Upload valid PDF
    up = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("report.pdf", _make_pdf_bytes(["EMEA grew 28% in Q4."]), "application/pdf")},
    )
    assert up.status_code == 201
    doc_id = up.json()["id"]

    # 14: User B cannot access User A's document
    assert client.get(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {token_b}"}).status_code == 403

    # 13: Background task fails safely -> status == 'failed', no unhandled crash
    with patch.object(AIProviderClient, "_call_gemini", side_effect=Exception("404 NOT_FOUND")):
        bg_fail = client.post(
            f"/api/documents/{doc_id}/analyze?background=true",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert bg_fail.status_code == 200

    st_fail = client.get(f"/api/documents/{doc_id}/status", headers={"Authorization": f"Bearer {token_a}"})
    assert st_fail.status_code == 200
    assert st_fail.json()["processing_status"] == "failed"
    assert "unavailable" in st_fail.json()["error_message"]

    # Retry succeeds without creating duplicate analysis records
    with patch.object(AIProviderClient, "generate_json", return_value=(_mock_ai_json(), {"total_tokens": 100})), \
         patch.object(AIProviderClient, "embed_texts", return_value=[[0.9, 0.1, 0.0]]), \
         patch.object(AIProviderClient, "generate", return_value=("EMEA grew 28% [Page 1].", {"total_tokens": 40})):
        retry_res = client.post(
            f"/api/documents/{doc_id}/analyze?background=true",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert retry_res.status_code == 200

        st_ok = client.get(f"/api/documents/{doc_id}/status", headers={"Authorization": f"Bearer {token_a}"})
        assert st_ok.json()["processing_status"] == "completed"
        assert db["analyses"].count_documents({"document_id": doc_id}) == 1
        assert db["document_chunks"].count_documents({"document_id": doc_id}) == 1

        # 15: Vector RAG Chat with source citations
        chat_res = client.post(
            f"/api/documents/{doc_id}/chat",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "What was EMEA growth?"},
        )
        assert chat_res.status_code == 200
        reply = chat_res.json()["latest_reply"]
        assert "28%" in reply["content"]
        assert "Page 1" in reply["references"]
        assert reply["retrieval_mode"] == "vector_embedding"

    # Cascading deletion cleans up all collections
    del_res = client.delete(f"/api/documents/{doc_id}", headers={"Authorization": f"Bearer {token_a}"})
    assert del_res.status_code == 200
    assert db["documents"].count_documents({}) == 0
    assert db["analyses"].count_documents({}) == 0
    assert db["document_chunks"].count_documents({}) == 0
    assert db["chat_history"].count_documents({}) == 0


def test_multi_conversation_chat_and_progress_stages(test_env):
    client, db, _ = test_env
    token_a = _register_and_login(client, "conv_a@example.com", "Conv A")
    token_b = _register_and_login(client, "conv_b@example.com", "Conv B")

    up = client.post(
        "/api/documents/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("conv.pdf", _make_pdf_bytes(["EMEA grew 28% in Q4."]), "application/pdf")},
    )
    assert up.status_code == 201
    assert up.json()["progress_percentage"] == 15
    assert up.json()["processing_stage"] == "Uploading document"
    doc_id = up.json()["id"]

    with patch.object(AIProviderClient, "generate_json", return_value=(_mock_ai_json(), {"total_tokens": 100})), \
         patch.object(AIProviderClient, "embed_texts", return_value=[[0.9, 0.1, 0.0]]), \
         patch.object(AIProviderClient, "generate", side_effect=[
             ("Reply 1 [Page 1].", {"total_tokens": 20}),
             ("Reply 2 [Page 1].", {"total_tokens": 20}),
             ("Reply Conv2 [Page 1].", {"total_tokens": 20}),
         ]):
        an = client.post(f"/api/documents/{doc_id}/analyze?background=false", headers={"Authorization": f"Bearer {token_a}"})
        assert an.status_code == 200

        st = client.get(f"/api/documents/{doc_id}/status", headers={"Authorization": f"Bearer {token_a}"})
        assert st.status_code == 200
        assert st.json()["processing_status"] == "completed"
        assert st.json()["processing_stage"] == "Analysis completed"
        assert st.json()["progress_percentage"] == 100

        # Create Conversation 1 (New Chat) -> contains welcome message
        c1 = client.post(f"/api/documents/{doc_id}/chat/conversations", headers={"Authorization": f"Bearer {token_a}"})
        assert c1.status_code == 201
        conv1_id = c1.json()["conversation_id"]
        assert "Hello! I've analyzed your document." in c1.json()["messages"][0]["content"]

        # Send two messages in Conversation 1
        m1 = client.post(
            f"/api/documents/{doc_id}/chat",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "First question", "conversation_id": conv1_id},
        )
        assert m1.status_code == 200
        assert len(m1.json()["messages"]) == 3  # welcome + user + assistant

        m2 = client.post(
            f"/api/documents/{doc_id}/chat",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "Second question", "conversation_id": conv1_id},
        )
        assert m2.status_code == 200
        assert len(m2.json()["messages"]) == 5

        # Create Conversation 2 (+ New Chat) -> old conversation preserved, new one starts fresh
        c2 = client.post(f"/api/documents/{doc_id}/chat/conversations", headers={"Authorization": f"Bearer {token_a}"})
        assert c2.status_code == 201
        conv2_id = c2.json()["conversation_id"]
        assert conv2_id != conv1_id
        assert len(c2.json()["messages"]) == 1

        m3 = client.post(
            f"/api/documents/{doc_id}/chat",
            headers={"Authorization": f"Bearer {token_a}"},
            json={"message": "Conv2 question", "conversation_id": conv2_id},
        )
        assert m3.status_code == 200
        assert len(m3.json()["messages"]) == 3

        # List conversations -> 2 conversations
        convs = client.get(f"/api/documents/{doc_id}/chat/conversations", headers={"Authorization": f"Bearer {token_a}"})
        assert convs.status_code == 200
        assert len(convs.json()) == 2

        # Switch back to Conversation 1 -> still has 5 messages, no mixing
        load_c1 = client.get(
            f"/api/documents/{doc_id}/chat?conversation_id={conv1_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert load_c1.status_code == 200
        assert len(load_c1.json()["messages"]) == 5

        # User B cannot access User A's conversations
        assert client.get(
            f"/api/documents/{doc_id}/chat/conversations",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code == 403
