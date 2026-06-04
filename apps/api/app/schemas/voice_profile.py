from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class VoiceProfileData(BaseModel):
    tone: str
    sentence_length: str
    vocabulary_level: str
    humor_level: str
    formatting_habits: str
    punctuation_style: str
    transition_words: list[str] = Field(default_factory=list)
    example_usage: str
    cta_style: str
    banned_phrases: list[str] = Field(default_factory=list)
    preferred_phrases: list[str] = Field(default_factory=list)
    summary: str


class VoiceProfileResponse(BaseModel):
    profile_json: VoiceProfileData
    model_used: str | None = None
    analyzed_at: datetime
    sample_count: int


class AnalyzeResponse(BaseModel):
    voice_profile: VoiceProfileResponse
