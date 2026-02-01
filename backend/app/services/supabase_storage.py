import os
from app.config import Config

# Lazy init to avoid import errors if supabase not configured
_client = None


def _get_client():
    global _client
    if _client is None:
        from supabase import create_client
        if not Config.SUPABASE_URL or not Config.SUPABASE_SERVICE_ROLE_KEY:
            return None
        _client = create_client(Config.SUPABASE_URL, Config.SUPABASE_SERVICE_ROLE_KEY)
    return _client


def upload_face_image(image_bytes: bytes, filename: str) -> str | None:
    """Upload face image to Supabase bucket. Returns public URL or None."""
    client = _get_client()
    if not client:
        return None
    bucket = Config.SUPABASE_BUCKET_NAME
    path = f"faces/{filename}"
    try:
        client.storage.from_(bucket).upload(path, image_bytes, {"content-type": "image/jpeg", "upsert": "true"})
        # Public URL (if bucket is public) or signed URL
        base = Config.SUPABASE_URL.rstrip("/")
        return f"{base}/storage/v1/object/public/{bucket}/{path}"
    except Exception:
        return None
