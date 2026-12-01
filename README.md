# TaskFlow API

A small, production-shaped task management REST API built with **FastAPI**, **SQLAlchemy**, and **JWT authentication**.

Each user registers an account, logs in to get a bearer token, and manages their own tasks — other users' tasks are never visible or editable, even by ID.

## Features

- Email/password registration with bcrypt password hashing
- JWT-based login and route protection
- Full CRUD on tasks (create, list, get, update, delete)
- Per-user data isolation (ownership enforced at the query level)
- Status tracking (`todo` / `in_progress` / `done`) with filtering
- Automatic OpenAPI docs at `/docs`
- Test suite covering auth, ownership, and task lifecycle (pytest + FastAPI `TestClient`)
- Dockerized, with a GitHub Actions CI pipeline running the test suite on every push

## Tech stack

Python · FastAPI · SQLAlchemy · Pydantic v2 · python-jose (JWT) · bcrypt · pytest · Docker · GitHub Actions

## Running locally

```bash
python -m venv .venv
.venv\Scripts\activate   # Windows (use `source .venv/bin/activate` on macOS/Linux)
pip install -r requirements-dev.txt

uvicorn app.main:app --reload
```

Visit `http://127.0.0.1:8000/docs` for interactive API docs.

## Running with Docker

```bash
docker build -t taskflow-api .
docker run -p 8000:8000 taskflow-api
```

## Running tests

```bash
pip install -r requirements-dev.txt
pytest -v
```

## API overview

| Method | Path            | Description                          | Auth required |
|--------|-----------------|---------------------------------------|----------------|
| POST   | `/auth/register`| Create an account                     | No             |
| POST   | `/auth/login`    | Get a JWT access token                | No             |
| GET    | `/tasks`         | List your tasks (optional `status_filter`) | Yes       |
| POST   | `/tasks`         | Create a task                         | Yes            |
| GET    | `/tasks/{id}`    | Get one of your tasks                 | Yes            |
| PATCH  | `/tasks/{id}`    | Update one of your tasks              | Yes            |
| DELETE | `/tasks/{id}`    | Delete one of your tasks              | Yes            |

## Design notes

- Database access is swappable via the `DATABASE_URL` environment variable — defaults to local SQLite, but works unchanged against Postgres/MySQL via SQLAlchemy.
- Tests run against an isolated SQLite file and override the `get_db` dependency rather than hitting the dev database.
- Ownership checks happen inside the query itself (`WHERE owner_id = ...`) rather than as an after-the-fact check, so a missing task and someone else's task both return a plain 404 — no information leak about what exists.
