from fastapi.testclient import TestClient

from app import config
from app.main import app

FORM_DATA = {
    "purpose": "Evaluating whether to enter into a business relationship with the other party.",
    "effectiveDate": "",
    "mndaTermType": "expires",
    "mndaTermYears": 1,
    "confidentialityTermType": "years",
    "confidentialityTermYears": 1,
    "governingLaw": "Delaware",
    "jurisdiction": "courts located in Wilmington, Delaware",
    "modifications": "",
    "parties": [
        {
            "companyName": "",
            "signatoryName": "",
            "title": "",
            "noticeAddress": "",
        },
        {
            "companyName": "",
            "signatoryName": "",
            "title": "",
            "noticeAddress": "",
        },
    ],
}


def chat_payload(message: str, form_data: dict | None = None) -> dict:
    return {
        "messages": [{"role": "user", "content": message}],
        "form_data": form_data or FORM_DATA,
    }


def test_chat_uses_deterministic_fallback_without_api_key(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload("Party 1 is Acme Inc and Party 2 is Beta LLC."),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["form_data"]["parties"][0]["companyName"] == "Acme Inc"
    assert data["form_data"]["parties"][1]["companyName"] == "Beta LLC"
    assert data["is_complete"] is False
    assert "effectiveDate" in data["missing_fields"]
    assert data["reply"].endswith("What is the effective date for the NDA?")


def test_chat_fallback_extracts_date_and_purpose(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload(
                "The effective date is 2026-07-15. Purpose is evaluating a vendor relationship."
            ),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["form_data"]["effectiveDate"] == "2026-07-15"
    assert data["form_data"]["purpose"] == "evaluating a vendor relationship"


def test_chat_fallback_splits_party_values_separated_by_comma(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post(
            "/api/chat",
            json=chat_payload("Party 1 company is Acme Inc, Party 2 company is Beta LLC."),
        )

    assert response.status_code == 200
    data = response.json()
    assert data["form_data"]["parties"][0]["companyName"] == "Acme Inc"
    assert data["form_data"]["parties"][1]["companyName"] == "Beta LLC"


def test_chat_fallback_party_shorthand_only_updates_company(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post("/api/chat", json=chat_payload("party 1: COMPANY A"))

    assert response.status_code == 200
    party = response.json()["form_data"]["parties"][0]
    assert party["companyName"] == "COMPANY A"
    assert party["signatoryName"] == ""
    assert party["title"] == ""
    assert party["noticeAddress"] == ""


def test_chat_rejects_invalid_payload(monkeypatch):
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    with TestClient(app) as client:
        response = client.post("/api/chat", json={"messages": []})

    assert response.status_code == 422


def test_chat_calls_openrouter_when_api_key_is_set(monkeypatch):
    from app.services import openrouter

    async def fake_generate(request):
        assert request.messages[0].content == "Hello"
        assert request.form_data.effectiveDate == ""
        return {
            "reply": "What is the effective date for the NDA?",
            "form_data": request.form_data.model_dump(),
            "is_complete": False,
            "missing_fields": ["effectiveDate"],
        }

    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "sk-test")
    monkeypatch.setattr(openrouter, "generate_chat_response", fake_generate)

    with TestClient(app) as client:
        response = client.post("/api/chat", json=chat_payload("Hello"))

    assert response.status_code == 200
    data = response.json()
    assert data["reply"] == "What is the effective date for the NDA?"
    assert data["missing_fields"] == ["effectiveDate"]
