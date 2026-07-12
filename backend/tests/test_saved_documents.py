from fastapi.testclient import TestClient

from app.main import app


def register(client: TestClient, email: str) -> str:
    response = client.post(
        "/api/auth/signup", json={"email": email, "password": "password123"}
    )
    assert response.status_code == 201
    return response.json()["token"]


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_save_requires_authentication():
    with TestClient(app) as client:
        response = client.post(
            "/api/documents",
            json={
                "document_type": "ai-addendum",
                "title": "My Draft",
                "form_data": {},
            },
        )
    assert response.status_code == 401


def test_save_then_list_returns_summary_without_form_data():
    with TestClient(app) as client:
        token = register(client, "saver@example.com")
        saved = client.post(
            "/api/documents",
            headers=auth_headers(token),
            json={
                "document_type": "ai-addendum",
                "title": "My Draft",
                "form_data": {"coverpage.customer": "Acme"},
            },
        )
        assert saved.status_code == 201
        listed = client.get("/api/documents", headers=auth_headers(token))

    assert listed.status_code == 200
    docs = listed.json()
    assert len(docs) == 1
    assert docs[0]["title"] == "My Draft"
    assert docs[0]["document_type"] == "ai-addendum"
    assert "form_data" not in docs[0]


def test_save_unknown_document_type_is_bad_request():
    with TestClient(app) as client:
        token = register(client, "badtype@example.com")
        response = client.post(
            "/api/documents",
            headers=auth_headers(token),
            json={
                "document_type": "does-not-exist",
                "title": "Nope",
                "form_data": {},
            },
        )
    assert response.status_code == 400


def test_get_one_returns_form_data_and_drops_unknown_keys():
    with TestClient(app) as client:
        token = register(client, "detail@example.com")
        doc_id = client.post(
            "/api/documents",
            headers=auth_headers(token),
            json={
                "document_type": "ai-addendum",
                "title": "Detail",
                "form_data": {"coverpage.customer": "Acme", "unknown.key": "x"},
            },
        ).json()["id"]
        response = client.get(
            f"/api/documents/{doc_id}", headers=auth_headers(token)
        )

    assert response.status_code == 200
    body = response.json()
    assert body["form_data"]["coverpage.customer"] == "Acme"
    assert "unknown.key" not in body["form_data"]


def test_documents_are_isolated_per_user():
    with TestClient(app) as client:
        token_a = register(client, "alice@example.com")
        token_b = register(client, "bob@example.com")
        doc_id = client.post(
            "/api/documents",
            headers=auth_headers(token_a),
            json={
                "document_type": "ai-addendum",
                "title": "Alice Only",
                "form_data": {},
            },
        ).json()["id"]

        b_list = client.get("/api/documents", headers=auth_headers(token_b))
        b_get = client.get(
            f"/api/documents/{doc_id}", headers=auth_headers(token_b)
        )

    assert b_list.json() == []
    assert b_get.status_code == 404
