from fastapi.testclient import TestClient

from app import config
from app.documents import get_registry
from app.main import app


def chat_payload(
    message: str,
    document_type: str | None = None,
    form_data: dict | None = None,
    history: list[dict] | None = None,
) -> dict:
    messages = history or [{"role": "user", "content": message}]
    return {
        "messages": messages,
        "document_type": document_type,
        "form_data": form_data or {},
    }


def test_catalog_lists_all_documents():
    with TestClient(app) as client:
        response = client.get("/api/catalog")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 11
    slugs = {entry["slug"] for entry in data}
    assert "mutual-nda" in slugs
    assert "mutual-nda-coverpage" not in slugs


def test_render_substitutes_and_flags_empty():
    with TestClient(app) as client:
        response = client.post(
            "/api/render",
            json={
                "document_type": "ai-addendum",
                "form_data": {"coverpage.customer": "Acme Corp"},
            },
        )

    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "AI Addendum"
    assert "CC BY 4.0" in data["attribution"]
    runs = [run for section in data["sections"] for run in section["runs"]]
    assert any(r["text"] == "Acme Corp" and not r["empty"] for r in runs)
    assert any(r["empty"] for r in runs)


def test_render_unknown_document_returns_404():
    with TestClient(app) as client:
        response = client.post(
            "/api/render",
            json={"document_type": "nope", "form_data": {}},
        )

    assert response.status_code == 404


def test_chat_without_document_type_asks_for_selection(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post("/api/chat", json=chat_payload("I need a document"))

    assert response.status_code == 200
    data = response.json()
    assert data["document_type"] is None
    assert data["is_complete"] is False
    assert "Cloud Service Agreement" in data["reply"]


def test_chat_fallback_fills_next_missing_field(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")
    registry = get_registry()
    doc = registry.docs["ai-addendum"]
    first_field = doc.fields[0]

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload("Acme Corp", document_type="ai-addendum"),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["document_type"] == "ai-addendum"
    assert data["form_data"][first_field.key] == "Acme Corp"
    assert data["is_complete"] is False
    assert data["reply"].startswith("What is the")


def test_chat_fallback_completes_when_all_fields_filled(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")
    registry = get_registry()
    doc = registry.docs["ai-addendum"]
    filled = {f.key: "value" for f in doc.fields}

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload(
                "done",
                document_type="ai-addendum",
                form_data=filled,
                history=[{"role": "assistant", "content": "ready"}],
            ),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["is_complete"] is True
    assert data["missing_fields"] == []
    assert "ready to download" in data["reply"]


def test_chat_rejects_invalid_payload(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post("/api/chat", json={"messages": []})

    assert response.status_code == 422


def test_chat_calls_openrouter_when_api_key_is_set(monkeypatch):
    from app.services import openrouter

    async def fake_generate(request):
        assert request.messages[0].content == "Hello"
        assert request.document_type == "ai-addendum"
        from app.schemas import ChatResponse

        return ChatResponse(
            reply="What is the Customer?",
            document_type="ai-addendum",
            form_data={},
            is_complete=False,
            missing_fields=["coverpage.customer"],
        )

    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "sk-test")
    monkeypatch.setattr(openrouter, "generate_chat_response", fake_generate)

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload("Hello", document_type="ai-addendum"),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["reply"] == "What is the Customer?"
    assert data["missing_fields"] == ["coverpage.customer"]


def test_openrouter_selection_prompt_lists_supported_docs():
    from app.services.openrouter import build_system_prompt

    prompt = build_system_prompt(None)
    assert "csa" in prompt
    assert "closest" in prompt.lower()


def test_openrouter_collection_prompt_lists_fields():
    from app.services.openrouter import build_system_prompt

    prompt = build_system_prompt("ai-addendum")
    assert "coverpage.customer" in prompt
    assert "AI Addendum" in prompt


def test_openrouter_finalize_recomputes_completeness():
    from app.schemas import ChatResponse
    from app.services.openrouter import _finalize

    registry = get_registry()
    filled = {f.key: "x" for f in registry.docs["ai-addendum"].fields}
    filled["unknown.key"] = "drop me"
    parsed = ChatResponse(
        reply="ok",
        document_type="ai-addendum",
        form_data=filled,
        is_complete=False,
        missing_fields=["bogus"],
    )

    result = _finalize(parsed)
    assert result.is_complete is True
    assert result.missing_fields == []
    assert "unknown.key" not in result.form_data
