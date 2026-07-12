from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    messages: list[ChatMessage] = Field(min_length=1, max_length=200)
    document_type: str | None = None
    form_data: dict[str, str] = Field(default_factory=dict)


class ChatResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reply: str
    document_type: str | None = None
    form_data: dict[str, str] = Field(default_factory=dict)
    is_complete: bool
    missing_fields: list[str]
    suggested_document_type: str | None = None


class CatalogEntry(BaseModel):
    slug: str
    name: str
    description: str


class FieldDef(BaseModel):
    key: str
    label: str
    group: str
    required: bool = True


class RenderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: str
    form_data: dict[str, str] = Field(default_factory=dict)


class RenderedRun(BaseModel):
    text: str
    empty: bool = False
    bold: bool = False


class RenderedBlock(BaseModel):
    depth: int
    marker: str
    style: str
    runs: list[RenderedRun]


class CoverField(BaseModel):
    label: str
    value: str


class RenderedCover(BaseModel):
    groups: dict[str, list[CoverField]]
    signatories: list[CoverField]


class RenderedDoc(BaseModel):
    title: str
    cover: RenderedCover
    sections: list[RenderedBlock]
    attribution: str = ""
    disclaimer: str = ""


class SignupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: int
    email: str


class AuthResponse(BaseModel):
    token: str
    user: UserOut


class SaveDocumentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: str = Field(min_length=1, max_length=128)
    title: str = Field(min_length=1, max_length=200)
    form_data: dict[str, str] = Field(default_factory=dict)


class SavedDocumentSummary(BaseModel):
    id: int
    title: str
    document_type: str
    created_at: int


class SavedDocumentDetail(SavedDocumentSummary):
    form_data: dict[str, str]
