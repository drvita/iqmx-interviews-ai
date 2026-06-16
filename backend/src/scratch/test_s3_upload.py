import os
import io
import boto3
from dotenv import load_dotenv

# Load .env from workspace
load_dotenv("/app/.env")

bucket = os.getenv("AWS_S3_BUCKET_NAME")
region = os.getenv("AWS_S3_REGION_NAME", "us-east-1")
access_key = os.getenv("AWS_ACCESS_KEY_ID")
secret_key = os.getenv("AWS_SECRET_ACCESS_KEY")
env = os.getenv("APP_ENV", "development")

print(f"Bucket: {bucket}")
print(f"Region: {region}")
print(f"Access Key: {access_key}")
print(f"Env: {env}")

try:
    s3 = boto3.client(
        "s3",
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        region_name=region
    )
    
    test_key = f"{env}/test_s3_upload_temp.txt"
    test_content = b"Verification of S3 storage integration."
    file_obj = io.BytesIO(test_content)
    
    print(f"Attempting to upload to S3 key: {test_key}...")
    s3.upload_fileobj(
        file_obj,
        bucket,
        test_key
    )
    
    print(f"Successfully uploaded! Object key: {test_key}")
    
    # Read back to verify
    print("Reading object back from S3...")
    response = s3.get_object(Bucket=bucket, Key=test_key)
    downloaded_content = response["Body"].read()
    assert downloaded_content == test_content
    print("Verification read successful! Content matches.")
    
    # Clean up
    print("Deleting temporary test object...")
    s3.delete_object(Bucket=bucket, Key=test_key)
    print("Test object deleted successfully.")
    print("\nVerification PASSED. S3 is fully functional and credentials are correct!")
    
except Exception as e:
    print(f"\nVerification FAILED: {e}")
