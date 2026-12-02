from datetime import timedelta

from app.auth import create_access_token


def test_expired_token_rejected(client):
    client.post("/auth/register", json={"email": "old@example.com", "password": "password123"})
    token = create_access_token({"sub": "old@example.com"}, expires_delta=timedelta(seconds=-1))
    res = client.get("/tasks", headers={"Authorization": f"Bearer {token}"})
    assert res.status_code == 401


def test_invalid_token_rejected(client):
    res = client.get("/tasks", headers={"Authorization": "Bearer not-a-real-token"})
    assert res.status_code == 401


def test_empty_task_list(auth_client):
    res = auth_client.get("/tasks")
    assert res.status_code == 200
    assert res.json() == []


def test_pagination_large_result_set(auth_client):
    for i in range(120):
        auth_client.post("/tasks", json={"title": f"Task {i}"})

    default = auth_client.get("/tasks").json()
    assert len(default) == 50

    page = auth_client.get("/tasks", params={"skip": 100, "limit": 100}).json()
    assert len(page) == 20

    first = {t["id"] for t in auth_client.get("/tasks", params={"limit": 60}).json()}
    second = {t["id"] for t in auth_client.get("/tasks", params={"skip": 60, "limit": 60}).json()}
    assert len(first | second) == 120 and not first & second

    assert auth_client.get("/tasks", params={"limit": 101}).status_code == 422


def test_root_redirects_to_docs(client):
    res = client.get("/", follow_redirects=False)
    assert res.status_code in (302, 307)
    assert res.headers["location"] == "/docs"


def test_cors_allows_frontend_origin(client):
    res = client.options(
        "/tasks",
        headers={"Origin": "https://example.com", "Access-Control-Request-Method": "GET"},
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") in ("*", "https://example.com")
