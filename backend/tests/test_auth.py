from fastapi.testclient import TestClient

from app.main import app


def signup(client: TestClient, email: str = "user@example.com", password: str = "password123"):
    return client.post("/api/auth/signup", json={"email": email, "password": password})


def test_signup_creates_user_and_returns_token():
    with TestClient(app) as client:
        response = signup(client, "New.User@Example.com")
    assert response.status_code == 201
    body = response.json()
    assert body["token"]
    # Email is normalized to lowercase.
    assert body["user"]["email"] == "new.user@example.com"
    assert body["user"]["id"]


def test_signup_duplicate_email_is_conflict_case_insensitive():
    with TestClient(app) as client:
        first = signup(client, "dupe@example.com")
        assert first.status_code == 201
        second = signup(client, "DUPE@example.com")
    assert second.status_code == 409


def test_signup_weak_password_is_rejected():
    with TestClient(app) as client:
        response = signup(client, "weak@example.com", "short")
    assert response.status_code == 422


def test_signup_malformed_email_is_rejected():
    with TestClient(app) as client:
        response = signup(client, "not-an-email", "password123")
    assert response.status_code == 400


def test_login_succeeds_with_correct_password():
    with TestClient(app) as client:
        signup(client, "login@example.com", "password123")
        response = client.post(
            "/api/auth/login",
            json={"email": "Login@example.com", "password": "password123"},
        )
    assert response.status_code == 200
    assert response.json()["token"]


def test_login_wrong_password_is_unauthorized():
    with TestClient(app) as client:
        signup(client, "wrong@example.com", "password123")
        response = client.post(
            "/api/auth/login",
            json={"email": "wrong@example.com", "password": "nope-nope-nope"},
        )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


def test_login_unknown_email_is_unauthorized_same_message():
    with TestClient(app) as client:
        response = client.post(
            "/api/auth/login",
            json={"email": "ghost@example.com", "password": "password123"},
        )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


def test_me_returns_current_user_with_token():
    with TestClient(app) as client:
        token = signup(client, "me@example.com").json()["token"]
        response = client.get(
            "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
        )
    assert response.status_code == 200
    assert response.json()["email"] == "me@example.com"


def test_me_without_token_is_unauthorized():
    with TestClient(app) as client:
        response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_me_with_garbage_token_is_unauthorized():
    with TestClient(app) as client:
        response = client.get(
            "/api/auth/me", headers={"Authorization": "Bearer not-a-real-token"}
        )
    assert response.status_code == 401


def test_logout_invalidates_token():
    with TestClient(app) as client:
        token = signup(client, "bye@example.com").json()["token"]
        headers = {"Authorization": f"Bearer {token}"}
        logout = client.post("/api/auth/logout", headers=headers)
        assert logout.status_code == 204
        after = client.get("/api/auth/me", headers=headers)
    assert after.status_code == 401
