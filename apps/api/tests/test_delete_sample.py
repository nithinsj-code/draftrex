import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app.config import Settings
from app.db.supabase_repo import SupabaseRepo
from app.deps import CurrentUser, get_current_user
from app.main import app
from app.routers.clients import get_repo


class DeleteSampleTests(unittest.TestCase):
    def setUp(self):
        settings = Settings(
            groq_api_key="test",
            supabase_url="https://supabase.example",
            supabase_service_role_key="test",
            supabase_jwt_secret="test",
        )
        self.repo = SupabaseRepo(settings)
        app.dependency_overrides[get_current_user] = lambda: CurrentUser(id="user-1")
        app.dependency_overrides[get_repo] = lambda: self.repo
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app, raise_server_exceptions=False)
        self.addCleanup(self.client.close)

    def delete_with_response(self, delete_response):
        requests = []

        def handle(request):
            requests.append(request)
            if request.method == "GET":
                return httpx.Response(200, json=[{"id": "client-1"}])
            return delete_response

        transport = httpx.MockTransport(handle)
        async_client = httpx.AsyncClient
        with patch(
            "app.db.supabase_repo.httpx.AsyncClient",
            side_effect=lambda **kwargs: async_client(transport=transport, **kwargs),
        ):
            response = self.client.delete("/clients/client-1/samples/sample-1")
        self.assertEqual(len(requests), 2)
        delete_request = requests[1]
        self.assertEqual(delete_request.method, "DELETE")
        self.assertEqual(delete_request.url.path, "/rest/v1/writing_samples")
        self.assertEqual(dict(delete_request.url.params), {
            "id": "eq.sample-1",
            "client_id": "eq.client-1",
            "user_id": "eq.user-1",
        })
        self.assertEqual(delete_request.headers["prefer"], "return=representation")
        return response

    def test_existing_sample_returns_no_content(self):
        response = self.delete_with_response(httpx.Response(200, json=[{"id": "sample-1"}]))
        self.assertEqual(response.status_code, 204)
        self.assertEqual(response.content, b"")

    def test_missing_or_unowned_sample_returns_not_found(self):
        response = self.delete_with_response(httpx.Response(200, json=[]))
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"detail": "Sample not found"})

    def test_database_error_is_not_reported_as_missing_sample(self):
        response = self.delete_with_response(httpx.Response(500, json={"message": "database error"}))
        self.assertEqual(response.status_code, 500)

    def test_missing_representation_is_not_reported_as_success(self):
        response = self.delete_with_response(httpx.Response(204))
        self.assertEqual(response.status_code, 500)


if __name__ == "__main__":
    unittest.main()
