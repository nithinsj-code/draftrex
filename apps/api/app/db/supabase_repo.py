from datetime import datetime
from typing import Any

import httpx

from app.config import Settings


class SupabaseRepo:
    def __init__(self, settings: Settings):
        self.base_url = f"{settings.supabase_url.rstrip('/')}/rest/v1"
        self.headers = {
            "apikey": settings.supabase_service_role_key,
            "Authorization": f"Bearer {settings.supabase_service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, str] | None = None,
        json: Any = None,
        prefer: str | None = None,
    ) -> httpx.Response:
        headers = dict(self.headers)
        if prefer:
            headers["Prefer"] = prefer
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.request(
                method,
                f"{self.base_url}/{path}",
                headers=headers,
                params=params,
                json=json,
            )
            return response

    async def get_profile(self, user_id: str) -> dict[str, Any] | None:
        response = await self._request(
            "GET",
            "profiles",
            params={"id": f"eq.{user_id}", "select": "*"},
        )
        if response.status_code != 200:
            return None
        rows = response.json()
        return rows[0] if rows else None

    async def update_profile(self, user_id: str, display_name: str) -> dict[str, Any] | None:
        response = await self._request(
            "PATCH",
            "profiles",
            params={"id": f"eq.{user_id}"},
            json={"display_name": display_name},
        )
        if response.status_code not in (200, 204):
            return None
        rows = response.json() if response.content else []
        return rows[0] if rows else None

    async def count_clients(self, user_id: str) -> int:
        response = await self._request(
            "GET",
            "clients",
            params={
                "user_id": f"eq.{user_id}",
                "select": "id",
            },
            prefer="count=exact",
        )
        if response.status_code != 200:
            return 0
        content_range = response.headers.get("content-range", "")
        if "/" in content_range:
            total = content_range.split("/")[-1]
            if total.isdigit():
                return int(total)
        return len(response.json())

    async def create_client(
        self, user_id: str, name: str, industry: str | None, notes: str | None
    ) -> dict[str, Any]:
        response = await self._request(
            "POST",
            "clients",
            json={
                "user_id": user_id,
                "name": name,
                "industry": industry,
                "notes": notes,
            },
        )
        response.raise_for_status()
        rows = response.json()
        return rows[0]

    async def list_clients(self, user_id: str) -> list[dict[str, Any]]:
        response = await self._request(
            "GET",
            "clients",
            params={
                "user_id": f"eq.{user_id}",
                "select": "*,writing_samples(count),voice_profiles(id)",
                "order": "created_at.desc",
            },
        )
        response.raise_for_status()
        return response.json()

    async def get_client(self, user_id: str, client_id: str) -> dict[str, Any] | None:
        response = await self._request(
            "GET",
            "clients",
            params={
                "id": f"eq.{client_id}",
                "user_id": f"eq.{user_id}",
                "select": "*",
            },
        )
        if response.status_code != 200:
            return None
        rows = response.json()
        return rows[0] if rows else None

    async def update_client(
        self, user_id: str, client_id: str, data: dict[str, Any]
    ) -> dict[str, Any] | None:
        response = await self._request(
            "PATCH",
            "clients",
            params={"id": f"eq.{client_id}", "user_id": f"eq.{user_id}"},
            json=data,
        )
        if response.status_code not in (200, 204):
            return None
        rows = response.json() if response.content else []
        return rows[0] if rows else None

    async def delete_client(self, user_id: str, client_id: str) -> bool:
        response = await self._request(
            "DELETE",
            "clients",
            params={"id": f"eq.{client_id}", "user_id": f"eq.{user_id}"},
        )
        return response.status_code in (200, 204)

    async def list_samples(self, user_id: str, client_id: str) -> list[dict[str, Any]]:
        response = await self._request(
            "GET",
            "writing_samples",
            params={
                "client_id": f"eq.{client_id}",
                "user_id": f"eq.{user_id}",
                "select": "*",
                "order": "sort_order.asc,created_at.asc",
            },
        )
        response.raise_for_status()
        return response.json()

    async def count_samples(self, user_id: str, client_id: str) -> int:
        samples = await self.list_samples(user_id, client_id)
        return len(samples)

    async def create_sample(
        self,
        user_id: str,
        client_id: str,
        title: str | None,
        content: str,
        sort_order: int,
    ) -> dict[str, Any]:
        response = await self._request(
            "POST",
            "writing_samples",
            json={
                "user_id": user_id,
                "client_id": client_id,
                "title": title,
                "content": content,
                "sort_order": sort_order,
            },
        )
        response.raise_for_status()
        rows = response.json()
        return rows[0]

    async def delete_sample(self, user_id: str, client_id: str, sample_id: str) -> bool:
        response = await self._request(
            "DELETE",
            "writing_samples",
            params={
                "id": f"eq.{sample_id}",
                "client_id": f"eq.{client_id}",
                "user_id": f"eq.{user_id}",
            },
            prefer="return=representation",
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list):
            raise ValueError("Expected deleted sample representation")
        return bool(rows)

    async def get_voice_profile(self, user_id: str, client_id: str) -> dict[str, Any] | None:
        response = await self._request(
            "GET",
            "voice_profiles",
            params={
                "client_id": f"eq.{client_id}",
                "user_id": f"eq.{user_id}",
                "select": "*",
            },
        )
        if response.status_code != 200:
            return None
        rows = response.json()
        return rows[0] if rows else None

    async def upsert_voice_profile(
        self,
        user_id: str,
        client_id: str,
        profile_json: dict[str, Any],
        model_used: str,
        sample_count: int,
    ) -> dict[str, Any]:
        existing = await self.get_voice_profile(user_id, client_id)
        payload = {
            "user_id": user_id,
            "client_id": client_id,
            "profile_json": profile_json,
            "model_used": model_used,
            "sample_count": sample_count,
            "analyzed_at": datetime.utcnow().isoformat(),
        }
        if existing:
            response = await self._request(
                "PATCH",
                "voice_profiles",
                params={"client_id": f"eq.{client_id}", "user_id": f"eq.{user_id}"},
                json=payload,
            )
        else:
            response = await self._request("POST", "voice_profiles", json=payload)
        response.raise_for_status()
        rows = response.json()
        return rows[0] if isinstance(rows, list) else rows

    async def create_rewrite_history(
        self,
        user_id: str,
        client_id: str,
        input_text: str,
        output_text: str,
    ) -> dict[str, Any]:
        response = await self._request(
            "POST",
            "rewrite_history",
            json={
                "user_id": user_id,
                "client_id": client_id,
                "input_text": input_text,
                "output_text": output_text,
            },
        )
        response.raise_for_status()
        rows = response.json()
        return rows[0]
