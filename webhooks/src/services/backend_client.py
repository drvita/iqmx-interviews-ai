import logging
from typing import Any

import httpx

from src.core.config import settings

logger = logging.getLogger(__name__)


class BackendInternalClientError(Exception):
    """Raised when an internal API request to the backend service fails."""

    def __init__(self, status_code: int, detail: str):
        self.status_code = status_code
        self.detail = detail
        super().__init__(f"Backend internal API error ({status_code}): {detail}")


class BackendInternalClient:
    """Typed HTTP client for calling backend internal endpoints authenticated with X-Internal-Secret."""

    def __init__(
        self,
        base_url: str | None = None,
        secret: str | None = None,
        timeout: float = 10.0,
        max_retries: int = 2,
    ):
        self.base_url = (base_url or settings.BACKEND_INTERNAL_URL).rstrip("/")
        self.secret = secret if secret is not None else settings.INTERNAL_API_SECRET
        self.timeout = timeout
        self.max_retries = max_retries

    @property
    def _headers(self) -> dict[str, str]:
        return {
            "X-Internal-Secret": self.secret,
            "Content-Type": "application/json",
        }

    def _url(self, path: str) -> str:
        return f"{self.base_url}{path}"

    def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        retry: bool = False,
    ) -> Any:
        attempts = (self.max_retries + 1) if retry else 1
        last_error: Exception | None = None

        for attempt in range(attempts):
            try:
                with httpx.Client(timeout=self.timeout) as client:
                    response = client.request(
                        method,
                        self._url(path),
                        headers=self._headers,
                        params=params,
                        json=json_body,
                    )
                if response.status_code >= 400:
                    try:
                        detail = response.json().get("detail", response.text)
                    except Exception:
                        detail = response.text
                    raise BackendInternalClientError(response.status_code, str(detail))
                return response.json()
            except (httpx.ConnectError, httpx.TimeoutException) as exc:
                last_error = exc
                logger.warning(
                    "Internal API %s %s failed (attempt %d/%d): %s",
                    method,
                    path,
                    attempt + 1,
                    attempts,
                    exc,
                )
        raise BackendInternalClientError(503, f"Service unavailable: {last_error}")

    def get_user_by_identity(self, provider: str, provider_user_id: str) -> dict[str, Any] | None:
        data = self._request(
            "GET",
            "/api/v1/internal/users/by-identity",
            params={"provider": provider, "provider_user_id": str(provider_user_id)},
            retry=True,
        )
        return data.get("user") if isinstance(data, dict) else None

    def register_candidate(
        self,
        full_name: str,
        email: str,
        phone: str,
        provider: str,
        provider_user_id: str,
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/register-candidate",
            json_body={
                "full_name": full_name,
                "email": email,
                "phone": phone,
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
        )

    def register_interviewer(
        self,
        full_name: str,
        email: str,
        phone: str,
        company_name: str,
        provider: str,
        provider_user_id: str,
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/register-interviewer",
            json_body={
                "full_name": full_name,
                "email": email,
                "phone": phone,
                "company_name": company_name,
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
        )

    def complete_profile(
        self,
        provider: str,
        provider_user_id: str,
        birth_date: str,
        gender: str,
        preferred_language: str = "es",
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/complete-profile",
            json_body={
                "provider": provider,
                "provider_user_id": str(provider_user_id),
                "birth_date": birth_date,
                "gender": gender,
                "preferred_language": preferred_language,
            },
        )

    def link_identity(
        self,
        email: str,
        provider: str,
        provider_user_id: str,
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/link-identity",
            json_body={
                "email": email,
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
        )

    def link_admin(
        self,
        email: str,
        code: str,
        provider: str,
        provider_user_id: str,
    ) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/link-admin",
            json_body={
                "email": email,
                "code": code,
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
        )

    def create_magic_link(self, provider: str, provider_user_id: str) -> dict[str, Any]:
        return self._request(
            "POST",
            "/api/v1/internal/users/magic-link",
            json_body={
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
        )

    def match_job_profiles(
        self,
        provider: str,
        provider_user_id: str,
        limit: int = 4,
    ) -> Any:
        return self._request(
            "GET",
            "/api/v1/internal/job-profiles/match",
            params={
                "provider": provider,
                "provider_user_id": str(provider_user_id),
                "limit": limit,
            },
            retry=True,
        )

    def list_job_profiles_by_interviewer(
        self,
        provider: str,
        provider_user_id: str,
    ) -> Any:
        return self._request(
            "GET",
            "/api/v1/internal/job-profiles/by-interviewer",
            params={
                "provider": provider,
                "provider_user_id": str(provider_user_id),
            },
            retry=True,
        )

    def get_interview_notifications(self, email: str) -> Any:
        return self._request(
            "GET",
            "/api/v1/internal/interviews/notifications",
            params={"email": email},
            retry=True,
        )


def get_backend_client() -> BackendInternalClient:
    """Factory returning a BackendInternalClient configured from environment settings."""
    return BackendInternalClient()
