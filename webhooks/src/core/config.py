import os


class Settings:
    @property
    def APP_ENV(self) -> str:
        return os.getenv("APP_ENV", "development").strip().lower()

    @property
    def SENTRY_DSN(self) -> str:
        return os.getenv("SENTRY_DSN", "").strip()

    @property
    def INTERNAL_API_SECRET(self) -> str:
        return os.getenv("INTERNAL_API_SECRET", "super-secret-key-change-it-in-production")

    @property
    def TELEGRAM_WEBHOOK_SECRET(self) -> str:
        return os.getenv("TELEGRAM_WEBHOOK_SECRET", "").strip()

    @property
    def BACKEND_INTERNAL_URL(self) -> str:
        return os.getenv("BACKEND_INTERNAL_URL", "http://localhost:8000").strip().rstrip("/")

    @property
    def CORS_ORIGINS(self) -> list[str]:
        cors_raw = os.getenv("CORS_ORIGINS", "")
        if cors_raw:
            return [origin.strip() for origin in cors_raw.split(",") if origin.strip()]
        return ["http://localhost:3000"]

    def validate(self):
        """
        Validates webhook settings.
        Raises ValueError if insecure configurations are found in production mode.
        """
        if self.APP_ENV == "production":
            insecure_default = "super-secret-key-change-it-in-production"
            
            if not self.INTERNAL_API_SECRET or self.INTERNAL_API_SECRET == insecure_default:
                raise ValueError("Security Error: INTERNAL_API_SECRET must be securely configured and overridden in production.")
                
            if not self.TELEGRAM_WEBHOOK_SECRET:
                raise ValueError("Security Error: TELEGRAM_WEBHOOK_SECRET must be set in production to verify Telegram webhook updates.")

            if "*" in self.CORS_ORIGINS:
                raise ValueError("Security Error: CORS_ORIGINS must not contain wildcard '*' in production.")

            if not self.BACKEND_INTERNAL_URL:
                raise ValueError("Security Error: BACKEND_INTERNAL_URL must be configured in production.")

settings = Settings()
