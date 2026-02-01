"""Face encoding and verification using DeepFace (ArcFace). No liveness in first version to avoid dlib install issues."""
import io
import numpy as np
from app.config import Config
from app.models.user import User


class FaceService:
    def __init__(self, db):
        self.db = db
        self.threshold = getattr(Config, "FACE_SIMILARITY_THRESHOLD", 0.6)
        self.duplicate_threshold = getattr(Config, "FACE_DUPLICATE_THRESHOLD", 0.7)

    def _get_embedding(self, image_bytes: bytes):
        """Get 128-d ArcFace embedding from image. Expects single face."""
        try:
            from deepface import DeepFace
            import cv2
            nparr = np.frombuffer(image_bytes, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return None
            objs = DeepFace.represent(img, model_name="ArcFace", detector_backend="opencv", enforce_detection=True)
            if not objs:
                return None
            return objs[0]["embedding"]
        except Exception:
            return None

    def _cosine_similarity(self, a, b):
        a, b = np.array(a, dtype=float), np.array(b, dtype=float)
        return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))

    def register_face(self, image_bytes: bytes, user_id: str, user_role: str, exclude_user_id: str = None):
        """Validate single face, get encoding, check duplicate against all other users. Returns {success, encoding?, error?}."""
        emb = self._get_embedding(image_bytes)
        if emb is None:
            return {"success": False, "error": "No face detected or invalid image"}

        # Duplicate check: compare with every other user's encoding
        users = User.collection(self.db).find({"faceRegistered": True, "faceEncoding": {"$exists": True}})
        for u in users:
            if exclude_user_id and str(u["_id"]) == exclude_user_id:
                continue
            enc = u.get("faceEncoding")
            if not enc:
                continue
            sim = self._cosine_similarity(emb, enc)
            if sim >= self.duplicate_threshold:
                return {"success": False, "error": "Face already registered for another user"}

        return {"success": True, "encoding": emb}

    def verify(self, image_bytes: bytes):
        """Get face from image, compare with all registered encodings. Returns {matched: bool, user?: dict}."""
        emb = self._get_embedding(image_bytes)
        if emb is None:
            return {"matched": False, "error": "No face detected"}

        users = User.collection(self.db).find({"faceRegistered": True, "faceEncoding": {"$exists": True}, "role": "student"})
        best_sim = -1
        best_user = None
        for u in users:
            enc = u.get("faceEncoding")
            if not enc:
                continue
            sim = self._cosine_similarity(emb, enc)
            if sim >= self.threshold and sim > best_sim:
                best_sim = sim
                best_user = u

        if best_user is None:
            return {"matched": False}
        return {
            "matched": True,
            "user": {
                "id": str(best_user["_id"]),
                "name": best_user.get("name"),
                "email": best_user.get("email"),
            },
        }
