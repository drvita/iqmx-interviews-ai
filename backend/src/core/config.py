import os


class Settings:
    @property
    def APP_ENV(self) -> str:
        return os.getenv("APP_ENV", "development").strip().lower()

    @property
    def SENTRY_DSN(self) -> str:
        return os.getenv("SENTRY_DSN", "").strip()

    @property
    def STORAGE_PROVIDER(self) -> str:
        return os.getenv("STORAGE_PROVIDER", "local").strip().lower()

    @property
    def AWS_ACCESS_KEY_ID(self) -> str:
        return os.getenv("AWS_ACCESS_KEY_ID", "").strip()

    @property
    def AWS_SECRET_ACCESS_KEY(self) -> str:
        return os.getenv("AWS_SECRET_ACCESS_KEY", "").strip()

    @property
    def AWS_S3_BUCKET_NAME(self) -> str:
        return os.getenv("AWS_S3_BUCKET_NAME", "").strip()

    @property
    def AWS_S3_REGION_NAME(self) -> str:
        return os.getenv("AWS_S3_REGION_NAME", "us-east-1").strip()

    @property
    def JWT_SECRET(self) -> str:
        val = os.getenv("JWT_SECRET", "").strip()
        return val if val else "super-secret-key-change-it-in-production"

    @property
    def JWT_ALGORITHM(self) -> str:
        return os.getenv("JWT_ALGORITHM", "HS256")

    @property
    def INTERNAL_API_SECRET(self) -> str:
        return os.getenv("INTERNAL_API_SECRET", "super-secret-key-change-it-in-production")

    @property
    def MAGIC_LINK_SECRET(self) -> str:
        return os.getenv("MAGIC_LINK_SECRET", "super-secret-key-change-it-in-production")

    @property
    def CORS_ORIGINS(self) -> list[str]:
        cors_raw = os.getenv("CORS_ORIGINS", "")
        if cors_raw:
            return [origin.strip() for origin in cors_raw.split(",") if origin.strip()]
        return ["http://localhost:8001", "http://localhost:3000"]

    def validate(self):
        """
        Validates security settings.
        Raises ValueError if insecure configuration defaults are used in production mode.
        """
        if self.APP_ENV == "production":
            insecure_default = "super-secret-key-change-it-in-production"
            
            if not self.JWT_SECRET or self.JWT_SECRET == insecure_default:
                raise ValueError("Security Error: JWT_SECRET must be securely configured and overridden in production.")
                
            if not self.INTERNAL_API_SECRET or self.INTERNAL_API_SECRET == insecure_default:
                raise ValueError("Security Error: INTERNAL_API_SECRET must be securely configured and overridden in production.")
                
            if not self.MAGIC_LINK_SECRET or self.MAGIC_LINK_SECRET == insecure_default:
                raise ValueError("Security Error: MAGIC_LINK_SECRET must be securely configured and overridden in production.")

            if "*" in self.CORS_ORIGINS:
                raise ValueError("Security Error: CORS_ORIGINS must not contain wildcard '*' in production.")

            if self.STORAGE_PROVIDER == "s3":
                if not all([self.AWS_ACCESS_KEY_ID, self.AWS_SECRET_ACCESS_KEY, self.AWS_S3_BUCKET_NAME]):
                    raise ValueError(
                        "Security Error: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_S3_BUCKET_NAME "
                        "must be set when STORAGE_PROVIDER=s3 in production."
                    )

settings = Settings()
