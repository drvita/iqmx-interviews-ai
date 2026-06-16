import io
import os
import shutil
import pytest
from unittest.mock import MagicMock, patch
from botocore.exceptions import ClientError
from src.core.config import settings
from src.services.storage import (
    LocalStorageService,
    S3StorageService,
    get_storage_service
)

def test_local_storage_service_flow():
    service = LocalStorageService()
    test_folder = "test_cvs"
    test_filename = "test_document.pdf"
    test_content = b"PDF dummy content"
    file_obj = io.BytesIO(test_content)

    # 1. Save File
    db_path = service.save_file(test_folder, test_filename, file_obj)
    assert db_path == f"/media/{test_folder}/{test_filename}"
    
    physical_path = db_path.lstrip("/")
    assert os.path.exists(physical_path)

    # 2. Read File
    read_bytes = service.read_file(db_path)
    assert read_bytes == test_content

    # 3. Delete File
    service.delete_file(db_path)
    assert not os.path.exists(physical_path)

    # Clean up the folder
    if os.path.exists(os.path.join("media", test_folder)):
        shutil.rmtree(os.path.join("media", test_folder))


@patch("src.services.storage.boto3.client")
def test_s3_storage_service_save(mock_boto_client):
    mock_s3 = MagicMock()
    mock_boto_client.return_value = mock_s3
    
    # Force settings mock values
    with patch.dict(os.environ, {
        "STORAGE_PROVIDER": "s3",
        "AWS_ACCESS_KEY_ID": "mock_id",
        "AWS_SECRET_ACCESS_KEY": "mock_key",
        "AWS_S3_BUCKET_NAME": "my-bucket",
        "AWS_S3_REGION_NAME": "us-west-2",
        "APP_ENV": "development"
    }):
        service = S3StorageService()
        test_content = b"PDF S3 content"
        file_obj = io.BytesIO(test_content)
        
        path = service.save_file("cvs", "resume.pdf", file_obj)
        
        assert path == "/media/cvs/resume.pdf"
        mock_s3.upload_fileobj.assert_called_once()
        # Verify the key includes the APP_ENV prefix
        call_args = mock_s3.upload_fileobj.call_args
        assert call_args[0][1] == "my-bucket"
        assert call_args[0][2] == "development/cvs/resume.pdf"


@patch("src.services.storage.boto3.client")
def test_s3_storage_service_read(mock_boto_client):
    mock_s3 = MagicMock()
    mock_boto_client.return_value = mock_s3
    
    # Mock download response body
    mock_body = MagicMock()
    mock_body.read.return_value = b"Downloaded content"
    mock_s3.get_object.return_value = {"Body": mock_body}

    with patch.dict(os.environ, {
        "STORAGE_PROVIDER": "s3",
        "AWS_ACCESS_KEY_ID": "mock_id",
        "AWS_SECRET_ACCESS_KEY": "mock_key",
        "AWS_S3_BUCKET_NAME": "my-bucket",
        "AWS_S3_REGION_NAME": "us-west-2",
        "APP_ENV": "development"
    }):
        service = S3StorageService()
        
        # Test with legacy absolute S3 URL
        s3_url = "https://my-bucket.s3.us-west-2.amazonaws.com/development/cvs/resume.pdf"
        content_legacy = service.read_file(s3_url)
        assert content_legacy == b"Downloaded content"
        mock_s3.get_object.assert_any_call(
            Bucket="my-bucket",
            Key="development/cvs/resume.pdf"
        )
        
        # Test with unified relative path
        relative_path = "/media/cvs/resume.pdf"
        content_rel = service.read_file(relative_path)
        assert content_rel == b"Downloaded content"
        mock_s3.get_object.assert_any_call(
            Bucket="my-bucket",
            Key="development/cvs/resume.pdf"
        )


@patch("src.services.storage.boto3.client")
def test_s3_storage_service_delete(mock_boto_client):
    mock_s3 = MagicMock()
    mock_boto_client.return_value = mock_s3

    with patch.dict(os.environ, {
        "STORAGE_PROVIDER": "s3",
        "AWS_ACCESS_KEY_ID": "mock_id",
        "AWS_SECRET_ACCESS_KEY": "mock_key",
        "AWS_S3_BUCKET_NAME": "my-bucket",
        "AWS_S3_REGION_NAME": "us-west-2",
        "APP_ENV": "development"
    }):
        service = S3StorageService()
        
        # Test delete with relative path
        relative_path = "/media/cvs/resume.pdf"
        service.delete_file(relative_path)
        mock_s3.delete_object.assert_called_once_with(
            Bucket="my-bucket",
            Key="development/cvs/resume.pdf"
        )


def test_storage_service_factory():
    with patch.dict(os.environ, {"STORAGE_PROVIDER": "local"}):
        service = get_storage_service()
        assert isinstance(service, LocalStorageService)

    with patch("src.services.storage.boto3.client"):
        with patch.dict(os.environ, {
            "STORAGE_PROVIDER": "s3",
            "AWS_ACCESS_KEY_ID": "mock_id",
            "AWS_SECRET_ACCESS_KEY": "mock_key",
            "AWS_S3_BUCKET_NAME": "my-bucket",
            "AWS_S3_REGION_NAME": "us-west-2"
        }):
            service = get_storage_service()
            assert isinstance(service, S3StorageService)
