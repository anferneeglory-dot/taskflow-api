from fastapi import FastAPI
from fastapi.responses import RedirectResponse

from . import models
from .database import Base, engine
from .routers import auth_router, tasks

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="TaskFlow API",
    description="A small, production-shaped task management API with JWT auth, per-user task ownership, and status tracking.",
    version="1.0.0",
)

app.include_router(auth_router.router)
app.include_router(tasks.router)


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}


@app.get("/", include_in_schema=False)
def root():
    return RedirectResponse(url="/docs")
