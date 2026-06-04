from datetime import datetime

from pydantic import BaseModel, Field


class SampleCreate(BaseModel):
    title: str | None = None
    content: str = Field(min_length=50, max_length=50000)


class SampleResponse(BaseModel):
    id: str
    client_id: str
    title: str | None = None
    content: str
    sort_order: int
    created_at: datetime
