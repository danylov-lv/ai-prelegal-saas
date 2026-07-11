from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class PartyInfo(BaseModel):
    model_config = ConfigDict(extra="forbid")

    companyName: str
    signatoryName: str
    title: str
    noticeAddress: str


class NdaFormData(BaseModel):
    model_config = ConfigDict(extra="forbid")

    purpose: str
    effectiveDate: str
    mndaTermType: Literal["expires", "untilTerminated"]
    mndaTermYears: int = Field(ge=1, le=99)
    confidentialityTermType: Literal["years", "perpetuity"]
    confidentialityTermYears: int = Field(ge=1, le=99)
    governingLaw: str
    jurisdiction: str
    modifications: str
    parties: tuple[PartyInfo, PartyInfo]


class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    messages: list[ChatMessage] = Field(min_length=1, max_length=40)
    form_data: NdaFormData


class ChatResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reply: str
    form_data: NdaFormData
    is_complete: bool
    missing_fields: list[str]
