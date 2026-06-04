from datetime import datetime

from pydantic import BaseModel, Field


class RewriteRequest(BaseModel):
    client_id: str
    input_text: str = Field(min_length=10, max_length=50000)


class RewriteResponse(BaseModel):
    output_text: str
    history_id: str


class MeResponse(BaseModel):
    id: str
    display_name: str | None = None
    email: str | None = None
    client_count: int = 0
    created_at: datetime | None = None


class MeUpdate(BaseModel):
    display_name: str = Field(min_length=1, max_length=200)
