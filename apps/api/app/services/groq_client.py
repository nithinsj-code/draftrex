from openai import AsyncOpenAI

from app.config import Settings


def get_groq_client(settings: Settings) -> AsyncOpenAI:
    return AsyncOpenAI(
        api_key=settings.groq_api_key,
        base_url="https://api.groq.com/openai/v1",
    )
