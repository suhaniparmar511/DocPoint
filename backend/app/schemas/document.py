from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, Field


class KeyPointItem(BaseModel):
    text: str
    reference: Optional[str] = None


class TopicItem(BaseModel):
    term: str
    description: Optional[str] = None
    reference: Optional[str] = None


class DefinitionItem(BaseModel):
    term: str
    definition: str
    reference: Optional[str] = None


class FactFigureItem(BaseModel):
    fact: str
    value: Optional[str] = None
    reference: Optional[str] = None


class FindingItem(BaseModel):
    statement: str
    reference: Optional[str] = None


class ActionItem(BaseModel):
    action: str
    owner: Optional[str] = None
    reference: Optional[str] = None


class QnAItem(BaseModel):
    question: str
    answer: str
    reference: Optional[str] = None


class StructuredAnalysisSchema(BaseModel):
    document_title: str = Field(default="Untitled Document")
    detected_document_type: str = Field(default="Document")
    quick_summary: str = Field(..., min_length=1)
    detailed_summary: str = Field(..., min_length=1)
    key_points: list[KeyPointItem] = Field(default_factory=list)
    main_topics: list[TopicItem] = Field(default_factory=list)
    important_definitions: list[DefinitionItem] = Field(default_factory=list)
    important_facts_and_figures: list[FactFigureItem] = Field(default_factory=list)
    findings: list[FindingItem] = Field(default_factory=list)
    action_items: list[ActionItem] = Field(default_factory=list)
    important_qna: list[QnAItem] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)
    source_references: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)


class DocumentResponse(BaseModel):
    id: str
    user_id: str
    original_filename: str
    file_type: str
    file_size: int
    processing_status: str
    processing_stage: Optional[str] = None
    progress_percentage: int = 0
    total_pages: Optional[int] = None
    total_sheets: Optional[int] = None
    error_message: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class DocumentStatusResponse(BaseModel):
    document_id: str
    processing_status: str
    processing_stage: Optional[str] = None
    progress_percentage: int = 0
    error_message: Optional[str] = None
    total_pages: Optional[int] = None
    total_sheets: Optional[int] = None
    updated_at: Optional[datetime] = None


class AnalysisResponse(BaseModel):
    id: str
    user_id: str
    document_id: str
    document_title: str = "Untitled Document"
    detected_document_type: str = "Document"
    quick_summary: str
    detailed_summary: str
    key_points: list[dict[str, Any]] = Field(default_factory=list)
    main_topics: list[dict[str, Any]] = Field(default_factory=list)
    important_definitions: list[dict[str, Any]] = Field(default_factory=list)
    important_facts_and_figures: list[dict[str, Any]] = Field(default_factory=list)
    findings: list[dict[str, Any]] = Field(default_factory=list)
    action_items: list[dict[str, Any]] = Field(default_factory=list)
    important_qna: list[dict[str, Any]] = Field(default_factory=list)
    keywords: list[str] = Field(default_factory=list)
    source_references: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    spreadsheet_insights: Optional[dict[str, Any]] = None
    processing_metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ChatMessageRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    conversation_id: Optional[str] = Field(default=None, max_length=100)


class ChatMessageItem(BaseModel):
    id: str
    role: str
    content: str
    conversation_id: Optional[str] = None
    references: list[str] = Field(default_factory=list)
    retrieval_mode: Optional[str] = None
    created_at: Optional[datetime] = None


class ConversationSummary(BaseModel):
    conversation_id: str
    document_id: str
    title: str
    message_count: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ChatResponse(BaseModel):
    document_id: str
    conversation_id: str
    messages: list[ChatMessageItem] = Field(default_factory=list)
    latest_reply: Optional[ChatMessageItem] = None


class HistoryItemResponse(BaseModel):
    analysis_id: str
    document_id: str
    original_filename: str
    file_type: str
    file_size: int
    quick_summary: str
    created_at: Optional[datetime] = None
