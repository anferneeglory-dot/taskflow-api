def test_create_and_list_task(auth_client):
    res = auth_client.post("/tasks", json={"title": "Write README", "description": "For the portfolio repo"})
    assert res.status_code == 201
    body = res.json()
    assert body["title"] == "Write README"
    assert body["status"] == "todo"

    res = auth_client.get("/tasks")
    assert res.status_code == 200
    assert len(res.json()) == 1


def test_update_task_status(auth_client):
    res = auth_client.post("/tasks", json={"title": "Ship it"})
    task_id = res.json()["id"]

    res = auth_client.patch(f"/tasks/{task_id}", json={"status": "done"})
    assert res.status_code == 200
    assert res.json()["status"] == "done"


def test_delete_task(auth_client):
    res = auth_client.post("/tasks", json={"title": "Temp"})
    task_id = res.json()["id"]

    res = auth_client.delete(f"/tasks/{task_id}")
    assert res.status_code == 204

    res = auth_client.get(f"/tasks/{task_id}")
    assert res.status_code == 404


def test_cannot_access_other_users_task(client):
    client.post("/auth/register", json={"email": "owner@example.com", "password": "password123"})
    owner_token = client.post(
        "/auth/login", data={"username": "owner@example.com", "password": "password123"}
    ).json()["access_token"]

    client.post("/auth/register", json={"email": "intruder@example.com", "password": "password123"})
    intruder_token = client.post(
        "/auth/login", data={"username": "intruder@example.com", "password": "password123"}
    ).json()["access_token"]

    client.headers.update({"Authorization": f"Bearer {owner_token}"})
    task_id = client.post("/tasks", json={"title": "Private task"}).json()["id"]

    client.headers.update({"Authorization": f"Bearer {intruder_token}"})
    res = client.get(f"/tasks/{task_id}")
    assert res.status_code == 404


def test_filter_tasks_by_status(auth_client):
    auth_client.post("/tasks", json={"title": "A", "status": "todo"})
    auth_client.post("/tasks", json={"title": "B", "status": "done"})

    res = auth_client.get("/tasks", params={"status_filter": "done"})
    assert res.status_code == 200
    assert len(res.json()) == 1
    assert res.json()[0]["title"] == "B"
