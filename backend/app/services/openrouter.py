from __future__ import annotations

import json

import httpx

from .. import config
from ..documents import get_registry
from ..schemas import ChatRequest, ChatResponse

# Response schema shared by both phases. `form_data` is an open string map so
# the model can return any document's fields; we validate against the registry
# after the call.
RESPONSE_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "reply": {"type": "string"},
        "document_type": {"type": ["string", "null"]},
        "form_data": {
            "type": "object",
            "additionalProperties": {"type": "string"},
        },
        "is_complete": {"type": "boolean"},
        "missing_fields": {"type": "array", "items": {"type": "string"}},
        "suggested_document_type": {"type": ["string", "null"]},
    },
    "required": [
        "reply",
        "document_type",
        "form_data",
        "is_complete",
        "missing_fields",
        "suggested_document_type",
    ],
}


def build_system_prompt(document_type: str | None) -> str:
    registry = get_registry()
    doc = registry.get(document_type)

    if doc is None:
        catalog_lines = "\n".join(
            f"- {entry['slug']}: {entry['name']} — {entry['description']}"
            for entry in registry.catalog
        )
        return (
            "You are an AI assistant that helps users draft legal documents.\n"
            "You can only generate the following supported document types "
            "(use the slug as document_type):\n"
            f"{catalog_lines}\n\n"
            "Identify which supported document the user wants and set "
            "document_type to its slug. If the user asks for a document that is "
            "not in the list, set document_type to null, set "
            "suggested_document_type to the slug of the closest supported "
            "document, and explain in reply that you cannot generate the "
            "requested document but can create the closest alternative. Do not "
            "collect field values yet — confirm the document type first. "
            "Return only JSON matching the provided schema."
        )

    field_lines = "\n".join(
        f"- {f.key} ({f.group}): {f.label}" for f in doc.fields
    )
    return (
        f"You are an AI assistant helping a user complete a {doc.name}.\n"
        f"Set document_type to \"{doc.slug}\".\n"
        "Extract information from the conversation into form_data, using these "
        "exact field keys:\n"
        f"{field_lines}\n\n"
        "Preserve existing form_data values unless the user clearly changes "
        "them. Ask one concise follow-up question for the most important "
        "missing field. Return only JSON matching the provided schema."
    )


def build_response_schema() -> dict:
    return RESPONSE_SCHEMA


class ChatProviderError(RuntimeError):
    pass


async def generate_chat_response(request: ChatRequest) -> ChatResponse:
    payload = _build_payload(request)
    headers = {
        "Authorization": f"Bearer {config.OPENROUTER_API_KEY}",
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:8000",
        "X-Title": "Prelegal",
    }
    url = f"{config.OPENROUTER_BASE_URL.rstrip('/')}/chat/completions"

    try:
        async with httpx.AsyncClient(timeout=config.OPENROUTER_TIMEOUT_SECONDS) as client:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
    except httpx.HTTPError as exc:
        raise ChatProviderError("OpenRouter request failed") from exc

    try:
        data = response.json()
        content = _extract_content(data)
        parsed = ChatResponse.model_validate_json(content)
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise ChatProviderError("OpenRouter returned an invalid structured response") from exc

    return _finalize(parsed)


def _finalize(parsed: ChatResponse) -> ChatResponse:
    """Recompute completeness server-side so it can never desync."""
    registry = get_registry()
    document_type = parsed.document_type
    form_data = registry.clean_form_data(document_type, parsed.form_data)
    missing, is_complete = registry.evaluate(document_type, form_data)
    return ChatResponse(
        reply=parsed.reply,
        document_type=document_type,
        form_data=form_data,
        is_complete=is_complete,
        missing_fields=missing,
        suggested_document_type=parsed.suggested_document_type,
    )


def _build_payload(request: ChatRequest) -> dict:
    recent_messages = request.messages[-20:]
    context = {
        "document_type": request.document_type,
        "form_data": request.form_data,
    }
    return {
        "model": config.OPENROUTER_MODEL,
        "messages": [
            {"role": "system", "content": build_system_prompt(request.document_type)},
            {
                "role": "system",
                "content": "Current context JSON: "
                + json.dumps(context, separators=(",", ":")),
            },
            *[message.model_dump() for message in recent_messages],
        ],
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": "LegalChatResponse",
                "strict": True,
                "schema": build_response_schema(),
            },
        },
    }


def _extract_content(data: dict) -> str:
    message = data["choices"][0]["message"]
    if parsed := message.get("parsed"):
        return json.dumps(parsed)
    content = message["content"]
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            item.get("text", "") for item in content if isinstance(item, dict)
        )
    raise TypeError("Unsupported OpenRouter content shape")
