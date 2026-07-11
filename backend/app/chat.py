from __future__ import annotations

from fastapi import APIRouter, HTTPException, status

from . import config
from .schemas import ChatRequest, ChatResponse
from .services.chat_fallback import build_fallback_response
from .services import openrouter

router = APIRouter(prefix="/api", tags=["chat"])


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
