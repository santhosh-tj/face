"""
FaceNet512 face recognition service using user's exact logic.
Pre-loads model and embeddings at startup.
"""
import cv2
import numpy as np
from deepface import DeepFace
from pathlib import Path
from typing import Optional, Dict, List
from bson import ObjectId

# ===================== CONFIG =====================
DATASET_DIR = "datasets"
MODEL_NAME = "Facenet512"
MAX_DIST = 0.55                 # Facenet512 cosine distance upper bound
MATCH_ACCEPT_PERCENT = 50.0     # ≥ 50% = accept identity
LOCK_FRAMES = 40                # keep identity for N frames
EMOTION_INTERVAL = 15           # analyze emotion every N frames
# =================================================


def cosine_distance(a, b):
    """Calculate cosine distance between two vectors."""
    return 1 - np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b))


def distance_to_percent(distance):
    """Convert distance to confidence percentage."""
    percent = (1 - distance / MAX_DIST) * 100
    return max(0.0, min(100.0, percent))


class FaceNet512Recognizer:
    """FaceNet512 face recognition using user's exact logic."""
    
    def __init__(self):
        self.model = None
        self.database = []
        self.face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )
        self.tracked_faces = {}
        self.next_face_id = 0
        self.frame_idx = 0
        self.is_loaded = False
        
    def load_model_and_embeddings(self):
        """Load FaceNet512 model and pre-compute embeddings from datasets."""
        if self.is_loaded:
            return True
        
        try:
            print("[INFO] Loading Facenet512 model...")
            self.model = DeepFace.build_model(MODEL_NAME)
            
            print("[INFO] Loading dataset embeddings...")
            self.database = []
            
            dataset_path = Path(DATASET_DIR)
            if not dataset_path.exists():
                print(f"[WARN] Dataset directory not found: {DATASET_DIR}")
                return False
            
            # Load embeddings from all user folders
            for person_dir in dataset_path.iterdir():
                if not person_dir.is_dir():
                    continue
                
                user_id = person_dir.name
                train_dir = person_dir / "train"
                
                if not train_dir.exists():
                    continue
                
                # Load embeddings from training images
                image_files = list(train_dir.glob("*.jpg"))
                if len(image_files) == 0:
                    continue
                
                print(f"[INFO] Loading embeddings for user {user_id} from {len(image_files)} images...")
                
                for img_path in image_files[:5]:  # Load only first 5 images to avoid memory issues
                    try:
                        embedding = DeepFace.represent(
                            img_path=str(img_path),
                            model_name=MODEL_NAME,
                            enforce_detection=False
                        )[0]["embedding"]
                        
                        self.database.append({
                            "user_id": user_id,
                            "embedding": np.array(embedding)
                        })
                    except Exception as e:
                        print(f"[WARN] Failed to load embedding from {img_path}: {str(e)}")
                        continue
            
            print(f"[INFO] ✓ Loaded {len(self.database)} embeddings from {len(set(e['user_id'] for e in self.database))} users")
            self.is_loaded = True
            return True
            
        except Exception as e:
            print(f"[ERROR] Failed to load model/embeddings: {str(e)}")
            import traceback
            traceback.print_exc()
            return False
    
    def recognize_face(self, image_bytes: bytes, db) -> Optional[Dict]:
        """
        Recognize face in image using FaceNet512.
        Returns: {"user_id": str, "name": str, "confidence": float, "bbox": dict} or None
        """
        if not self.is_loaded:
            print("[WARN] Model not loaded yet")
            return None
        
        try:
            # Decode image
            nparr = np.frombuffer(image_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is None:
                return None
            
            # Detect faces
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = self.face_cascade.detectMultiScale(gray, 1.3, 5)
            
            if len(faces) == 0:
                return None
            
            # Get largest face
            (x, y, w, h) = max(faces, key=lambda rect: rect[2] * rect[3])
            face_img = frame[y:y+h, x:x+w]
            
            # Generate embedding for this face
            embedding = DeepFace.represent(
                img_path=face_img,
                model_name=MODEL_NAME,
                enforce_detection=False
            )[0]["embedding"]
            
            embedding = np.array(embedding)
            
            # Compare with database
            best_user_id = None
            best_dist = 1.0
            
            for ref in self.database:
                dist = cosine_distance(embedding, ref["embedding"])
                if dist < best_dist:
                    best_dist = dist
                    best_user_id = ref["user_id"]
            
            match_percent = distance_to_percent(best_dist)
            
            # Emotion Detection (Throttled for all faces)
            emotion = "unknown"
            self.frame_idx += 1
            
            if self.frame_idx % EMOTION_INTERVAL == 0:
                try:
                    emo_analysis = DeepFace.analyze(
                        img_path=face_img,
                        actions=["emotion"],
                        enforce_detection=False,
                        silent=True
                    )
                    emotion = emo_analysis[0]["dominant_emotion"]
                    self.last_emotion = emotion
                except Exception as e:
                    emotion = getattr(self, "last_emotion", "neutral")
            else:
                emotion = getattr(self, "last_emotion", "neutral")

            # Output result structure
            output = {
                "user_id": None,  # Default to unknown
                "name": "Unknown",
                "rollNo": "",
                "confidence": match_percent,
                "emotion": emotion,
                "bbox": {
                    "x": int(x),
                    "y": int(y),
                    "w": int(w),
                    "h": int(h)
                }
            }

            # Accept if confidence >= 50%
            if match_percent >= MATCH_ACCEPT_PERCENT and best_user_id:
                # Get user details from database
                from app.models.user import User
                user = User.collection(db).find_one({"_id": ObjectId(best_user_id)})
                
                if user:
                    output["user_id"] = best_user_id
                    output["name"] = user.get("name", "Unknown")
                    output["rollNo"] = user.get("rollNo", "")
            
            return output
            
        except Exception as e:
            print(f"[ERROR] Recognition error: {str(e)}")
            import traceback
            traceback.print_exc()
            return None


# Global recognizer instance
_recognizer = None


def get_recognizer():
    """Get or create global FaceNet512 recognizer instance."""
    global _recognizer
    if _recognizer is None:
        _recognizer = FaceNet512Recognizer()
        # Load model and embeddings on first access
        _recognizer.load_model_and_embeddings()
    return _recognizer
