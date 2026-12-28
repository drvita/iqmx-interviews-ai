import os
import shutil
import urllib.parse
from abc import ABC, abstractmethod
from typing import BinaryIO

import boto3
from botocore.exceptions import ClientError

from src.core.config import settings


class StorageService(ABC):
    @abstractmethod
    def save_file(self, folder: str, filename: str, file_obj: BinaryIO) -> str:
        """
        Saves a file to the configured storage provider.
        Returns the public URL or file path reference.
        """
        pass

    @abstractmethod
    def read_file(self, path: str) -> bytes:
        """
        Reads a file from the configured storage provider.
        Returns the file content as bytes.
        """
        pass

    @abstractmethod
    def delete_file(self, path: str) -> None:
        """
        Deletes a file from the configured storage provider.
        """
        pass


class LocalStorageService(StorageService):
    def save_file(self, folder: str, filename: str, file_obj: BinaryIO) -> str:
        upload_dir = os.path.join("media", folder)
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, filename)
        
        # Seek back to the beginning of the file object if needed
        try:
            file_obj.seek(0)
        except Exception:
            pass

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file_obj, buffer)
            
        return f"/media/{folder}/{filename}"

    def read_file(self, path: str) -> bytes:
        physical_path = path.lstrip("/")
        if not os.path.exists(physical_path):
            raise FileNotFoundError(f"Local file not found at: {physical_path}")
            
        with open(physical_path, "rb") as f:
            return f.read()

    def delete_file(self, path: str) -> None:
        physical_path = path.lstrip("/")
        if os.path.exists(physical_path):
            try:
                os.remove(physical_path)
            except OSError:
                pass


class S3StorageService(StorageService):
    def __init__(self):
        self.bucket = settings.AWS_S3_BUCKET_NAME
        self.region = settings.AWS_S3_REGION_NAME
        self.s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=self.region
        )

    def _extract_s3_key(self, path: str) -> str:
        if path.startswith("http://") or path.startswith("https://"):
            # Parse the URL and get the key path, removing leading slash
            parsed_url = urllib.parse.urlparse(path)
            key = parsed_url.path.lstrip("/")
            return key
            
        clean_path = path.lstrip("/")
        if clean_path.startswith("media/"):
            parts = clean_path.split("/")
            if len(parts) >= 3:
                folder = parts[1]
                filename = "/".join(parts[2:])
                return f"{settings.APP_ENV}/{folder}/{filename}"
        return clean_path

    def save_file(self, folder: str, filename: str, file_obj: BinaryIO) -> str:
        # Key path prefixed with the current environment for folder isolation
        key = f"{settings.APP_ENV}/{folder}/{filename}"
        
        try:
            file_obj.seek(0)
        except Exception:
            pass

        try:
            self.s3_client.upload_fileobj(
                file_obj,
                self.bucket,
                key
            )
        except ClientError as e:
            raise RuntimeError(f"Failed to upload file to S3: {e}")
            
        return f"/media/{folder}/{filename}"

    def read_file(self, path: str) -> bytes:
        key = self._extract_s3_key(path)
        try:
            response = self.s3_client.get_object(Bucket=self.bucket, Key=key)
            return response["Body"].read()
        except ClientError as e:
            raise RuntimeError(f"Failed to read file from S3: {e}")

    def delete_file(self, path: str) -> None:
        key = self._extract_s3_key(path)
        try:
            self.s3_client.delete_object(Bucket=self.bucket, Key=key)
        except ClientError:
            pass


def get_storage_service() -> StorageService:
    if settings.STORAGE_PROVIDER == "s3":
        return S3StorageService()
    return LocalStorageService()
