from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from . import config
from .documents import get_registry
from .schemas import (
    CatalogEntry,
    ChatRequest,
    ChatResponse,
    RenderRequest,
    RenderedDoc,
)
from .services.chat_fallback import build_fallback_response
from .services import openrouter

router = APIRouter(prefix="/api", tags=["documents"])


@router.get("/catalog", response_model=list[CatalogEntry])
def catalog() -> list[CatalogEntry]:
    return [CatalogEntry(**entry) for entry in get_registry().catalog]


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    if not config.OPENROUTER_API_KEY:
        return build_fallback_response(request)

    try:
        return await openrouter.generate_chat_response(request)
    except openrouter.ChatProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI chat provider failed. Please try again later.",
        ) from exc


@router.post("/render", response_model=RenderedDoc)
def render(request: RenderRequest) -> RenderedDoc:
    try:
        return RenderedDoc(**get_registry().render(request.document_type, request.form_data))
    except KeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Unknown document type.",
        ) from exc
