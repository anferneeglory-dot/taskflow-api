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
- Pagination on task listing (`skip` / `limit`)
- Test suite covering auth (incl. expired/invalid JWTs), ownership, pagination, and task lifecycle (pytest + FastAPI `TestClient`)
- React front end (Vite) with its own Vitest test suite
- Dockerized, with a GitHub Actions CI pipeline running the backend and frontend tests on every push

## Tech stack

Python · FastAPI · React · Vite · Vitest · SQLAlchemy · Pydantic v2 · python-jose (JWT) · bcrypt · pytest · Docker · GitHub Actions

## Live demo

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/anferneeglory-dot/taskflow-api)

- **Web app (React):** https://taskflow-web-athy.onrender.com — sign up, log in, add, filter and update tasks.
- **API docs (Swagger):** https://taskflow-api-4e9t.onrender.com/docs

Hosted on Render's free tier via the included `render.yaml` blueprint (free instances sleep when idle, so the first request can take ~30s; the demo uses SQLite, so data resets on redeploy).

## Running locally

```bash
python -m venv .venv
.venv\Scripts\activate   # Windows (use `source .venv/bin/activate` on macOS/Linux)
pip install -r requirements-dev.txt

uvicorn app.main:app --reload
```

Visit `http://127.0.0.1:8000/docs` for interactive API docs.

## Front end

A small React 19 + Vite app in [`frontend/`](frontend) that talks to the API (JWT stored in localStorage, 401 logs you out). Tested with Vitest + Testing Library.

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173 (set VITE_API_URL to point at a local API)
npm test
```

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
| GET    | `/tasks`         | List your tasks (optional `status_filter`, `skip`, `limit` ≤ 100) | Yes |
| POST   | `/tasks`         | Create a task                         | Yes            |
| GET    | `/tasks/{id}`    | Get one of your tasks                 | Yes            |
| PATCH  | `/tasks/{id}`    | Update one of your tasks              | Yes            |
| DELETE | `/tasks/{id}`    | Delete one of your tasks              | Yes            |

## Design notes

- Database access is swappable via the `DATABASE_URL` environment variable — defaults to local SQLite, but works unchanged against Postgres/MySQL via SQLAlchemy.
- Tests run against an isolated SQLite file and override the `get_db` dependency rather than hitting the dev database.
- Ownership checks happen inside the query itself (`WHERE owner_id = ...`) rather than as an after-the-fact check, so a missing task and someone else's task both return a plain 404 — no information leak about what exists.
