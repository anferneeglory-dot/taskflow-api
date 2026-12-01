def test_register_and_login(client):
    res = client.post("/auth/register", json={"email": "a@example.com", "password": "password123"})
    assert res.status_code == 201
    assert res.json()["email"] == "a@example.com"

    res = client.post("/auth/login", data={"username": "a@example.com", "password": "password123"})
    assert res.status_code == 200
    assert "access_token" in res.json()


def test_register_duplicate_email_fails(client):
    client.post("/auth/register", json={"email": "dup@example.com", "password": "password123"})
    res = client.post("/auth/register", json={"email": "dup@example.com", "password": "password123"})
    assert res.status_code == 400


def test_login_wrong_password_fails(client):
    client.post("/auth/register", json={"email": "b@example.com", "password": "password123"})
    res = client.post("/auth/login", data={"username": "b@example.com", "password": "wrong"})
    assert res.status_code == 401


def test_tasks_require_auth(client):
    res = client.get("/tasks")
    assert res.status_code == 401
