import json

from openai import AsyncOpenAI, RateLimitError

from app.config import Settings
from app.schemas.voice_profile import VoiceProfileData
from app.services.groq_client import get_groq_client

REWRITE_SYSTEM = (
    "You rewrite content to match a specific client voice. "
    "Preserve all facts, names, numbers, and claims from the input. "
    "Do not add new facts, statistics, quotes, or promises. "
    "Do not use phrases from banned_phrases. Prefer preferred_phrases when natural. "
    "Output ONLY the rewritten text with no preamble or markdown fences."
)

REWRITE_USER_TEMPLATE = """Client voice profile (JSON):
{profile_json}

---
Input to rewrite:
{input_text}"""


async def rewrite_content(
    settings: Settings,
    profile: VoiceProfileData,
    input_text: str,
) -> str:
    client: AsyncOpenAI = get_groq_client(settings)
    profile_json = json.dumps(profile.model_dump(), indent=2)

    try:
        response = await client.chat.completions.create(
            model=settings.groq_model,
            messages=[
                {"role": "system", "content": REWRITE_SYSTEM},
                {
                    "role": "user",
                    "content": REWRITE_USER_TEMPLATE.format(
                        profile_json=profile_json,
                        input_text=input_text,
                    ),
                },
            ],
            temperature=0.5,
            max_tokens=4096,
        )
    except RateLimitError:
        raise

    output = (response.choices[0].message.content or "").strip()
    if output.startswith("```"):
        lines = output.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        output = "\n".join(lines).strip()
    return output
