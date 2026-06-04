from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import clients, health, me, rewrite


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="DraftRex API",
    description="Multi-client voice profile API for freelance writers",
    version="1.0.0",
    lifespan=lifespan,
)

try:
    _settings = get_settings()
    _origins = _settings.cors_origins
except Exception:
    _origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(me.router)
app.include_router(clients.router)
app.include_router(rewrite.router)
