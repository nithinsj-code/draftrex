from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, status
from openai import RateLimitError

from app.config import Settings, get_settings
from app.db.supabase_repo import SupabaseRepo
from app.deps import CurrentUser, get_current_user
from app.schemas.client import ClientCreate, ClientDetail, ClientSummary
from app.schemas.sample import SampleCreate, SampleResponse
from app.schemas.voice_profile import AnalyzeResponse, VoiceProfileData, VoiceProfileResponse
from app.services.voice_analyzer import analyze_voice

router = APIRouter(prefix="/clients", tags=["clients"])

MIN_SAMPLES = 3
MAX_SAMPLES = 5


def get_repo(settings: Annotated[Settings, Depends(get_settings)]) -> SupabaseRepo:
    return SupabaseRepo(settings)


def _parse_client_summary(row: dict[str, Any]) -> ClientSummary:
    samples_embed = row.get("writing_samples")
    if isinstance(samples_embed, list) and samples_embed:
        sample_count = samples_embed[0].get("count", 0)
    else:
        sample_count = 0
    voice_profiles = row.get("voice_profiles")
    has_voice = bool(voice_profiles) if isinstance(voice_profiles, list) else bool(voice_profiles)
    return ClientSummary(
        id=row["id"],
        name=row["name"],
        industry=row.get("industry"),
        notes=row.get("notes"),
        sample_count=sample_count,
        has_voice_profile=has_voice,
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.post("", response_model=ClientSummary, status_code=status.HTTP_201_CREATED)
async def create_client(
    body: ClientCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    row = await repo.create_client(user.id, body.name, body.industry, body.notes)
    return ClientSummary(
        id=row["id"],
        name=row["name"],
        industry=row.get("industry"),
        notes=row.get("notes"),
        sample_count=0,
        has_voice_profile=False,
        created_at=row["created_at"],
        updated_at=row["updated_at"],
    )


@router.get("", response_model=list[ClientSummary])
async def list_clients(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    rows = await repo.list_clients(user.id)
    return [_parse_client_summary(row) for row in rows]


@router.get("/{client_id}", response_model=ClientDetail)
async def get_client(
    client_id: str,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    client = await repo.get_client(user.id, client_id)
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    samples = await repo.list_samples(user.id, client_id)
    voice = await repo.get_voice_profile(user.id, client_id)

    return ClientDetail(
        id=client["id"],
        name=client["name"],
        industry=client.get("industry"),
        notes=client.get("notes"),
        sample_count=len(samples),
        has_voice_profile=voice is not None,
        created_at=client["created_at"],
        updated_at=client["updated_at"],
        samples=[SampleResponse(**s) for s in samples],
        voice_profile=voice.get("profile_json") if voice else None,
        voice_analyzed_at=voice.get("analyzed_at") if voice else None,
    )


@router.post("/{client_id}/samples", response_model=SampleResponse, status_code=status.HTTP_201_CREATED)
async def add_sample(
    client_id: str,
    body: SampleCreate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    client = await repo.get_client(user.id, client_id)
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    count = await repo.count_samples(user.id, client_id)
    if count >= MAX_SAMPLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum {MAX_SAMPLES} samples allowed per client",
        )

    row = await repo.create_sample(
        user.id, client_id, body.title, body.content, sort_order=count
    )
    return SampleResponse(**row)


@router.delete("/{client_id}/samples/{sample_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sample(
    client_id: str,
    sample_id: str,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    client = await repo.get_client(user.id, client_id)
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    deleted = await repo.delete_sample(user.id, client_id, sample_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sample not found")
    return None


@router.post("/{client_id}/analyze", response_model=AnalyzeResponse)
async def analyze_client_voice(
    client_id: str,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
    settings: Annotated[Settings, Depends(get_settings)],
):
    client = await repo.get_client(user.id, client_id)
    if not client:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")

    samples = await repo.list_samples(user.id, client_id)
    if len(samples) < MIN_SAMPLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Add at least {MIN_SAMPLES} writing samples before analyzing",
        )
    if len(samples) > MAX_SAMPLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Maximum {MAX_SAMPLES} samples allowed",
        )

    try:
        profile_data: VoiceProfileData = await analyze_voice(settings, samples)
    except RateLimitError:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit reached. Try again in a minute.",
        ) from None
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    voice_row = await repo.upsert_voice_profile(
        user.id,
        client_id,
        profile_data.model_dump(),
        settings.groq_model,
        len(samples),
    )

    analyzed_at = voice_row.get("analyzed_at")
    if isinstance(analyzed_at, str):
        analyzed_at = datetime.fromisoformat(analyzed_at.replace("Z", "+00:00"))

    return AnalyzeResponse(
        voice_profile=VoiceProfileResponse(
            profile_json=profile_data,
            model_used=settings.groq_model,
            analyzed_at=analyzed_at,
            sample_count=len(samples),
        )
    )
