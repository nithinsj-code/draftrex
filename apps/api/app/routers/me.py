from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.db.supabase_repo import SupabaseRepo
from app.deps import CurrentUser, get_current_user
from app.schemas.rewrite import MeResponse, MeUpdate

router = APIRouter(prefix="/me", tags=["me"])


def get_repo(settings: Annotated[Settings, Depends(get_settings)]) -> SupabaseRepo:
    return SupabaseRepo(settings)


@router.get("", response_model=MeResponse)
async def get_me(
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    profile = await repo.get_profile(user.id)
    client_count = await repo.count_clients(user.id)
    return MeResponse(
        id=user.id,
        display_name=profile.get("display_name") if profile else None,
        email=user.email,
        client_count=client_count,
        created_at=profile.get("created_at") if profile else None,
    )


@router.patch("", response_model=MeResponse)
async def update_me(
    body: MeUpdate,
    user: Annotated[CurrentUser, Depends(get_current_user)],
    repo: Annotated[SupabaseRepo, Depends(get_repo)],
):
    updated = await repo.update_profile(user.id, body.display_name)
    if not updated:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Update failed")
    client_count = await repo.count_clients(user.id)
    return MeResponse(
        id=user.id,
        display_name=updated.get("display_name"),
        email=user.email,
        client_count=client_count,
        created_at=updated.get("created_at"),
    )
