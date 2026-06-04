from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from openai import RateLimitError

from app.config import Settings, get_settings
from app.db.supabase_repo import SupabaseRepo
from app.deps import CurrentUser, get_current_user
from app.schemas.rewrite import RewriteRequest, RewriteResponse
from app.schemas.voice_profile import VoiceProfileData
from app.services.rewriter import rewrite_content

router = APIRouter(tags=["rewrite"])


def get_repo(settings: Annotated[Settings, Depends(get_settings)]) -> SupabaseRepo:
    return SupabaseRepo(settings)


@router.post("/rewrite", response_model=RewriteResponse)
async def rewrite(
    body: RewriteRequest,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
    settings: Annotated[Settings, Depends(get_settings)],
):
    client = await repo.get_client(user.id, body.client_id)
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    voice = await repo.get_voice_profile(user.id, body.client_id)
    if not voice:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Analyze this client's voice before rewriting",
        )

    try:
        profile = VoiceProfileData.model_validate(voice["profile_json"])
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Invalid voice profile stored",
        ) from exc

    try:
        output_text = await rewrite_content(settings, profile, body.input_text)
    except RateLimitError:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit reached. Try again in a minute.",
        ) from None

    history = await repo.create_rewrite_history(
        user.id, body.client_id, body.input_text, output_text
    )

    return RewriteResponse(output_text=output_text, history_id=history["id"])
