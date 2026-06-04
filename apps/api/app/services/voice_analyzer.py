import json
import re

from openai import AsyncOpenAI, RateLimitError

from app.config import Settings
from app.schemas.voice_profile import VoiceProfileData
from app.services.groq_client import get_groq_client

ANALYZE_SYSTEM = (
    "You are an expert writing-style analyst for freelance client work. "
    "Output ONLY valid JSON matching the schema. Infer style from samples; "
    "do not invent biographical facts about the author."
)

ANALYZE_USER_TEMPLATE = """Analyze these writing samples for ONE client voice.

Samples:
{samples_block}

Return JSON with exactly these keys:
tone, sentence_length, vocabulary_level, humor_level, formatting_habits,
punctuation_style, transition_words (array), example_usage, cta_style,
banned_phrases (array), preferred_phrases (array), summary (string).

Be specific and grounded in the samples."""


def _build_samples_block(samples: list[dict]) -> str:
    blocks = []
    for i, sample in enumerate(samples, start=1):
        title = sample.get("title") or f"Sample {i}"
        content = sample.get("content", "")
        blocks.append(f"### {title}\n{content}")
    return "\n\n".join(blocks)


def _extract_json(text: str) -> dict:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", text)
        if not match:
            raise ValueError("No JSON object in model response") from None
        return json.loads(match.group())


async def analyze_voice(
    settings: Settings,
    samples: list[dict],
    *,
    retry: bool = True,
) -> VoiceProfileData:
    client: AsyncOpenAI = get_groq_client(settings)
    samples_block = _build_samples_block(samples)
    messages = [
        {"role": "system", "content": ANALYZE_SYSTEM},
        {
            "role": "user",
            "content": ANALYZE_USER_TEMPLATE.format(samples_block=samples_block),
        },
    ]

    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=messages,
            temperature=0.4,
            max_tokens=4096,
            response_format={"type": "json_object"},
        )
    except RateLimitError:
        raise
    except Exception:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=messages,
            temperature=0.4,
            max_tokens=4096,
        )

    content = response.choices[0].message.content or ""
    try:
        data = _extract_json(content)
        return VoiceProfileData.model_validate(data)
    except (ValueError, Exception):
        if retry:
            return await analyze_voice(settings, samples, retry=False)
        raise ValueError("Failed to parse voice profile from model response") from None
