from __future__ import annotations

import json

import httpx

from .. import config
from ..schemas import ChatRequest, ChatResponse

PARTY_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "companyName": {"type": "string"},
        "signatoryName": {"type": "string"},
        "title": {"type": "string"},
        "noticeAddress": {"type": "string"},
    },
    "required": ["companyName", "signatoryName", "title", "noticeAddress"],
}

FORM_DATA_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "purpose": {"type": "string"},
        "effectiveDate": {"type": "string"},
        "mndaTermType": {"type": "string", "enum": ["expires", "untilTerminated"]},
        "mndaTermYears": {"type": "integer", "minimum": 1, "maximum": 99},
        "confidentialityTermType": {"type": "string", "enum": ["years", "perpetuity"]},
        "confidentialityTermYears": {"type": "integer", "minimum": 1, "maximum": 99},
        "governingLaw": {"type": "string"},
        "jurisdiction": {"type": "string"},
        "modifications": {"type": "string"},
        "parties": {
            "type": "array",
            "items": PARTY_SCHEMA,
            "minItems": 2,
            "maxItems": 2,
        },
    },
    "required": [
        "purpose",
        "effectiveDate",
        "mndaTermType",
        "mndaTermYears",
        "confidentialityTermType",
        "confidentialityTermYears",
        "governingLaw",
        "jurisdiction",
        "modifications",
        "parties",
    ],
}

CHAT_RESPONSE_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "reply": {"type": "string"},
        "form_data": FORM_DATA_SCHEMA,
        "is_complete": {"type": "boolean"},
        "missing_fields": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["reply", "form_data", "is_complete", "missing_fields"],
}

SYSTEM_PROMPT = """You are an AI assistant helping a user complete a Mutual Non-Disclosure Agreement.
Extract information from the conversation into the provided NdaFormData shape.
Preserve existing form_data values unless the user clearly changes them.
Use defaults for MNDA term settings unless the user asks for different terms.
Ask one concise follow-up question for the most important missing information.
Return only JSON matching the provided schema.
"""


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
        return ChatResponse.model_validate_json(content)
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise ChatProviderError("OpenRouter returned an invalid structured response") from exc


def _build_payload(request: ChatRequest) -> dict:
    recent_messages = request.messages[-20:]
    return {
        "model": config.OPENROUTER_MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "system",
                "content": "Current form_data JSON: "
                + json.dumps(request.form_data.model_dump(), separators=(",", ":")),
            },
            *[message.model_dump() for message in recent_messages],
        ],
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": "NdaChatResponse",
                "strict": True,
                "schema": CHAT_RESPONSE_SCHEMA,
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
