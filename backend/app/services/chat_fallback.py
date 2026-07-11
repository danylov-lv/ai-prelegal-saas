"""Deterministic, document-agnostic chat fallback (no API key required).

The fallback drives a simple one-field-at-a-time interview:
- before a document type is chosen, it asks the user to pick one;
- once chosen, it records the user's latest message as the answer to the
  field asked about on the previous turn (the first still-missing field),
  then asks for the next missing field.

It performs no smart extraction; it just fills fields with raw answers. This
is enough for local development, tests, and demos.
"""

from __future__ import annotations

from ..documents import DocumentDef, get_registry
from ..schemas import ChatRequest, ChatResponse


def build_fallback_response(request: ChatRequest) -> ChatResponse:
    registry = get_registry()
    doc = registry.get(request.document_type)

    if doc is None:
        names = ", ".join(entry["name"] for entry in registry.catalog)
        return ChatResponse(
            reply=(
                "Which document would you like to create? "
                f"I can help with: {names}."
            ),
            document_type=None,
            form_data={},
            is_complete=False,
            missing_fields=[],
            suggested_document_type=None,
        )

    form_data = registry.clean_form_data(request.document_type, dict(request.form_data))
    last_user = _last_user_message(request)

    missing, _ = registry.evaluate(request.document_type, form_data)
    if last_user and missing:
        form_data[missing[0]] = last_user

    missing, is_complete = registry.evaluate(request.document_type, form_data)
    reply = _next_prompt(doc, missing, is_complete)

    return ChatResponse(
        reply=reply,
        document_type=request.document_type,
        form_data=form_data,
        is_complete=is_complete,
        missing_fields=missing,
        suggested_document_type=None,
    )


def _last_user_message(request: ChatRequest) -> str:
    for message in reversed(request.messages):
        if message.role == "user":
            return message.content.strip()
    return ""


def _next_prompt(doc: DocumentDef, missing: list[str], is_complete: bool) -> str:
    if is_complete:
        return f"All set — your {doc.name} is ready to download."
    labels = {f.key: f.label for f in doc.fields}
    return f"What is the {labels[missing[0]]}?"
