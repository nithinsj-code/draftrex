from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field

from app.schemas.sample import SampleResponse
from app.schemas.voice_profile import VoiceProfileData


class ClientCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    industry: str | None = None
    notes: str | None = None


class ClientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    industry: str | None = None
    notes: str | None = None


class ClientSummary(BaseModel):
    id: str
    name: str
    industry: str | None = None
    notes: str | None = None
    sample_count: int = 0
    has_voice_profile: bool = False
    created_at: datetime
    updated_at: datetime


class ClientDetail(ClientSummary):
    samples: list[SampleResponse] = Field(default_factory=list)
    voice_profile: dict[str, Any] | None = None
    voice_analyzed_at: datetime | None = None
