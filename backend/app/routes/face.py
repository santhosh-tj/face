"""Face recognition routes with FaceNet512 for registration and real-time recognition."""
from flask import Blueprint, request, jsonify, current_app
from app.extensions import get_mongo, require_auth
from app.models.user import User
from app.models.session import Session
from app.services.face_service import FaceService
from app.services.attendance_service import mark_attendance
from app.services.geo_service import is_inside_geofence
from app.services.supabase_storage import (
    upload_multiple_faces,
    save_multiple_embeddings,
    get_face_embeddings
)
import base64
import cv2
import numpy as np
import uuid
from pathlib import Path
from datetime import datetime

bp = Blueprint("face", __name__)

# Temporary storage for registration sessions
registration_sessions = {}


@bp.route("/register/start", methods=["POST"])
@require_auth(roles=["student"])
def start_face_registration():
    """
    Initialize face registration session for a student.
    Returns session configuration.
    """
    try:
        data = request.get_json() or {}
        current_user = request.current_user
        user_id = current_user["sub"]  # subject = user_id
        
        # Get number of images from request or use default
        num_images = data.get("numImages", 50)
        if num_images < 30 or num_images > 100:
            return jsonify({"error": "Number of images must be between 30 and 100"}), 400
        
        # Create session
        session_id = str(uuid.uuid4())
        registration_sessions[session_id] = {
            "user_id": user_id,
            "num_images": num_images,
            "captured_images": [],
            "captured_count": 0,
            "started_at": datetime.utcnow().isoformat()
        }
        
        return jsonify({
            "success": True,
            "sessionId": session_id,
            "numImages": num_images,
            "message": "Registration session started"
        })
        
    except Exception as e:
        print(f"Error starting registration: {str(e)}")
        return jsonify({"error": str(e)}), 500


@bp.route("/register/frame", methods=["POST"])
def capture_frame():
    """
    Capture and save face images using OpenCV Haar Cascade.
    Based on user's capture_faces.py logic.
    """
    try:
        print("[DEBUG] Received frame capture request")
        
        # Get session ID from form data (multipart/form-data) or JSON
        session_id = request.form.get("sessionId") or (request.get_json(silent=True) or {}).get("sessionId")
        print(f"[DEBUG] Session ID: {session_id}")
        
        if not session_id or session_id not in registration_sessions:
            print(f"[ERROR] Invalid or expired session ID: {session_id}")
            return jsonify({"error": "Invalid or expired session. Please refresh and try again."}), 400
        
        session_data = registration_sessions[session_id]
        user_id = session_data["user_id"]
        
        # Get image from file upload
        image_bytes = None
        if request.files.get("image"):
            image_bytes = request.files["image"].read()
            print(f"[DEBUG] Got image from files: {len(image_bytes)} bytes")
        
        if not image_bytes:
            print("[ERROR] No image bytes received")
            return jsonify({"error": "Image required"}), 400
        
        # Decode image
        nparr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            return jsonify({"error": "Failed to decode image"}), 400
        
        # Detect face using Haar Cascade (like capture_faces.py)
        face_cascade = cv2.CascadeClassifier(
            cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        )
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) == 0:
            return jsonify({
                "success": False,
                "error": "No face detected",
                "progress": session_data["captured_count"]
            })
        
        # Get the largest face (if multiple detected)
        (x, y, w, h) = max(faces, key=lambda rect: rect[2] * rect[3])
        
        # Extract and resize face to 224x224 (like capture_faces.py)
        face = frame[y:y+h, x:x+w]
        face_resized = cv2.resize(face, (224, 224))
        
        # Save to local datasets folder
        save_dir = Path("datasets") / user_id / "train"
        save_dir.mkdir(parents=True, exist_ok=True)
        
        count = session_data["captured_count"]
        save_path = save_dir / f"{count}.jpg"
        cv2.imwrite(str(save_path), face_resized)
        
        session_data["captured_count"] += 1
        progress = session_data["captured_count"]
        total = session_data["num_images"]
        
        print(f"[INFO] Saved face image {progress}/{total} to {save_path}")
        
        # Convert numpy int32 to Python int for JSON serialization
        bbox = {"x": int(x), "y": int(y), "w": int(w), "h": int(h)}
        
        return jsonify({
            "success": True,
            "progress": int(progress),
            "total": int(total),
            "percentage": float((progress / total) * 100),
            "bbox": bbox
        })
        
    except Exception as e:
        import traceback
        print(f"Error capturing frame: {str(e)}")
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500


@bp.route("/register/complete", methods=["POST"])
def complete_registration():
    """
    Generate FaceNet512 embeddings using DeepFace and save to MongoDB.
    Based on user's recognition script logic.
    """
    try:
        print("[DEBUG] Complete registration request received")
        data = request.get_json() or {}
        session_id = data.get("sessionId")
        
        print(f"[DEBUG] Session ID from request: {session_id}")
        print(f"[DEBUG] Available sessions: {list(registration_sessions.keys())}")
        
        if not session_id or session_id not in registration_sessions:
            print(f"[ERROR] Session not found: {session_id}")
            return jsonify({"error": "Invalid or expired session. Please refresh and start again."}), 400
        
        session_data = registration_sessions[session_id]
        user_id = session_data["user_id"]
        print(f"[DEBUG] Processing registration for user: {user_id}")
        
        if session_data["captured_count"] < 30:
            return jsonify({"error": f"Insufficient images. Captured {session_data['captured_count']}, need at least 30"}), 400
        
        # Load images from datasets folder
        dataset_dir = Path("datasets") / user_id / "train"
        if not dataset_dir.exists():
            return jsonify({"error": "No training images found"}), 500
        
        image_files = list(dataset_dir.glob("*.jpg"))
        print(f"[INFO] Found {len(image_files)} images in {dataset_dir}")
        
        if len(image_files) == 0:
            return jsonify({"error": "No images saved"}), 500
        
        # Generate FaceNet512 embeddings
        print(f"[INFO] Generating FaceNet512 embeddings from {len(image_files)} images...")
        
        from deepface import DeepFace
        embeddings_generated = []
        failed_count = 0
        
        # Process images in batches to avoid memory issues
        # Use only first 10 images for faster processing and better performance
        images_to_process = image_files[:min(10, len(image_files))]
        
        for idx, img_path in enumerate(images_to_process):
            try:
                print(f"[INFO] Processing image {idx + 1}/{len(images_to_process)}...")
                
                # Generate embedding using FaceNet512
                embedding_obj = DeepFace.represent(
                    img_path=str(img_path),
                    model_name="Facenet512",
                    enforce_detection=False
                )
                
                if isinstance(embedding_obj, list):
                    embedding = embedding_obj[0]["embedding"]
                else:
                    embedding = embedding_obj["embedding"]
                
                embeddings_generated.append(embedding)
                
            except Exception as e:
                print(f"[WARN] Failed to generate embedding for {img_path}: {str(e)}")
                failed_count += 1
                continue
        
        if len(embeddings_generated) == 0:
            return jsonify({"error": "Failed to generate any embeddings. Please try again."}), 500
        
        print(f"[INFO] Successfully generated {len(embeddings_generated)} embeddings")
        
        # Use the first embedding as the primary encoding
        primary_embedding = embeddings_generated[0]
        
        # Save to MongoDB
        db = get_mongo()
        from bson import ObjectId
        
        User.collection(db).update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {
                "faceRegistered": True,
                "faceEncoding": primary_embedding,
                "faceEmbeddings": embeddings_generated,
                "faceRegisteredAt": datetime.utcnow(),
                "numFaceImages": len(image_files),
                "numEmbeddings": len(embeddings_generated)
            }}
        )
        
        print(f"[INFO] ✓ Face registration completed successfully for user {user_id}")
        
        # Reload the face recognition database
        try:
            from app.services.face_recognition_simple import get_recognizer
            recognizer = get_recognizer()
            recognizer.load_model_and_embeddings()
            print("[INFO] ✓ Face database reloaded")
        except Exception as e:
            print(f"[WARN] Failed to reload face database: {str(e)}")
        
        # Clean up session
        del registration_sessions[session_id]
        
        success_rate = (len(embeddings_generated) / len(images_to_process)) * 100
        
        return jsonify({
            "success": True,
            "message": "Face registration completed successfully",
            "stats": {
                "images_captured": len(image_files),
                "images_processed": len(images_to_process),
                "embeddings_generated": len(embeddings_generated),
                "failed": failed_count,
                "success_rate": f"{success_rate:.1f}%"
            }
        })
        
    except Exception as e:
        import traceback
        print(f"Error completing registration: {str(e)}")
        print(traceback.format_exc())
        return jsonify({"error": str(e)}), 500


@bp.route("/recognize/realtime", methods=["POST"])
@require_auth(roles=["faculty", "student"])
def recognize_realtime():
    """
    Real-time face recognition endpoint.
    Returns list of detected faces with recognition results.
    """
    try:
        db = get_mongo()
        current_user = request.current_user
        
        # Get image
        image_bytes = None
        if request.files.get("image"):
            image_bytes = request.files["image"].read()
        else:
            data = request.get_json() or {}
            b64 = data.get("image") or data.get("base64")
            if b64:
                if "," in b64:
                    b64 = b64.split(",")[1]
                image_bytes = base64.b64decode(b64)
        
        if not image_bytes:
            return jsonify({"error": "Image required"}), 400
        
        # Get options
        data = request.get_json() or {}
        analyze_emotion = data.get("analyzeEmotion", True)
        
        # Initialize face service and build database if needed
        face_service = FaceService(db)
        if len(face_service.face_database) == 0:
            face_service.build_face_database()
        
        # Recognize faces
        result = face_service.recognize_face_realtime(image_bytes, analyze_emotion)
        
        if not result.get("success"):
            return jsonify(result), 400
        
        return jsonify(result)
        
    except Exception as e:
        print(f"Error in realtime recognition: {str(e)}")
        return jsonify({"error": str(e)}), 500


@bp.route("/attendance/mark", methods=["POST"])
@require_auth(roles=["faculty", "student"])
def mark_attendance_with_face():
    """
    Mark attendance with face verification.
    For mobile mode, also checks GPS location.
    """
    try:
        db = get_mongo()
        current_user = request.current_user
        
        # Get parameters
        data = request.get_json() or {}
        session_id = data.get("sessionId") or request.form.get("sessionId")
        expected_student_id = data.get("studentId") or request.form.get("studentId")
        lat = data.get("lat") or request.form.get("lat")
        lng = data.get("lng") or request.form.get("lng")
        
        if not session_id:
            return jsonify({"error": "sessionId required"}), 400
        
        # Get session
        session = Session.collection(db).find_one({"sessionId": session_id})
        if not session:
            return jsonify({"error": "Session not found"}), 404
        
        # Get image
        image_bytes = None
        if request.files.get("image"):
            image_bytes = request.files["image"].read()
        elif data.get("image"):
            b64 = data["image"]
            if "," in b64:
                b64 = b64.split(",")[1]
            image_bytes = base64.b64decode(b64)
        
        if not image_bytes:
            return jsonify({"error": "Image required"}), 400
        
        # Verify face
        face_service = FaceService(db)
        verify_result = face_service.verify(image_bytes)
        
        if not verify_result.get("matched"):
            return jsonify({
                "success": False,
                "error": "No face detected or face not recognized",
                "matched": False
            })
        
        user = verify_result["user"]
        student_id = user["id"]
        student_name = user["name"]
        confidence = verify_result["confidence"]
        
        # For student role, verify it's their own face
        if current_user["role"] == "student":
            if student_id != current_user["sub"]:
                return jsonify({
                    "success": False,
                    "error": "Face does not match your profile",
                    "matched": True,
                    "detected_user": user["name"]
                })
        
        # Check GPS for mobile mode
        if session.get("mode") == "mobile" and lat is not None and lng is not None:
            loc = session.get("gpsLocation")
            radius = session.get("gpsRadius") or 50
            
            if not loc or "lat" not in loc or "lng" not in loc:
                return jsonify({
                    "success": False,
                    "error": "Session has no GPS location configured",
                    "matched": True
                })
            
            try:
                lat_f, lng_f = float(lat), float(lng)
                if not is_inside_geofence(lat_f, lng_f, loc["lat"], loc["lng"], radius):
                    return jsonify({
                        "success": False,
                        "error": "You are outside the allowed location",
                        "matched": True,
                        "distance_check_failed": True
                    })
            except (TypeError, ValueError):
                return jsonify({
                    "success": False,
                    "error": "Invalid coordinates",
                    "matched": True
                })
        
        # Mark attendance
        subject = session.get("subject", "")
        class_name = session.get("class", "")
        mode = session.get("mode", "webcam")
        
        success, msg = mark_attendance(db, session_id, student_id, student_name, subject, class_name, mode)
        
        return jsonify({
            "success": success,
            "message": msg,
            "matched": True,
            "user": user,
            "confidence": confidence,
            "alreadyMarked": msg == "Already marked"
        })
        
    except Exception as e:
        print(f"Error marking attendance: {str(e)}")
        return jsonify({"error": str(e)}), 500


@bp.route("/verify", methods=["POST"])
@require_auth(roles=["faculty", "student"])
def verify():
    """
    Legacy verify endpoint for backward compatibility.
    Accept image (file or base64). Optionally sessionId, lat, lng for mobile mode.
    Returns matched user or unknown. If sessionId provided and matched, can auto-mark attendance.
    """
    db = get_mongo()

    # Get image
    image_bytes = None
    if request.files.get("image"):
        image_bytes = request.files["image"].read()
    else:
        data = request.get_json() or {}
        b64 = data.get("image") or data.get("base64")
        if b64:
            if "," in b64:
                b64 = b64.split(",")[1]
            image_bytes = base64.b64decode(b64)

    if not image_bytes:
        return jsonify({"error": "Image required (file or base64)"}), 400

    session_id = request.form.get("sessionId") or (request.get_json() or {}).get("sessionId")
    lat = request.form.get("lat") or (request.get_json() or {}).get("lat")
    lng = request.form.get("lng") or (request.get_json() or {}).get("lng")
    auto_mark = request.form.get("autoMark") or (request.get_json() or {}).get("autoMark", True)

    # Use FaceNet512 recognizer
    from app.services.face_recognition_simple import get_recognizer
    recognizer = get_recognizer()
    
    result = recognizer.recognize_face(image_bytes, db)
    
    if not result:
        return jsonify({"matched": False, "error": "No face detected or not recognized"})

    # Determine match status
    matched = result["user_id"] is not None
    
    user = {
        "id": result["user_id"],
        "name": result["name"],
        "rollNo": result.get("rollNo", "")
    }
    student_id = result["user_id"]
    student_name = result["name"]

    # If mobile mode and session provided, check GPS (only if matched)
    if matched and session_id and lat is not None and lng is not None:
        session = Session.collection(db).find_one({"sessionId": session_id})
        if session and session.get("mode") == "mobile":
            loc = session.get("gpsLocation")
            radius = session.get("gpsRadius") or 50
            if not loc or "lat" not in loc or "lng" not in loc:
                return jsonify({"matched": True, "user": user, "error": "Session has no GPS location", "attendanceMarked": False})
            try:
                lat_f, lng_f = float(lat), float(lng)
                if not is_inside_geofence(lat_f, lng_f, loc["lat"], loc["lng"], radius):
                    return jsonify({"matched": True, "user": user, "error": "Outside allowed location", "attendanceMarked": False})
            except (TypeError, ValueError):
                return jsonify({"matched": True, "user": user, "error": "Invalid coordinates", "attendanceMarked": False})

    # Optionally mark attendance (only if matched)
    attendance_marked = False
    already_marked = False
    if matched and session_id and auto_mark:
        session = Session.collection(db).find_one({"sessionId": session_id})
        if session:
            subject = session.get("subject", "")
            class_name = session.get("class", "")
            mode = session.get("mode", "webcam")
            success, msg = mark_attendance(db, session_id, student_id, student_name, subject, class_name, mode)
            attendance_marked = success
            already_marked = msg == "Already marked"

    return jsonify({
        "matched": matched,
        "user": user,
        "confidence": result.get("confidence", 0),
        "emotion": result.get("emotion", "neutral"),
        "bbox": result.get("bbox"),
        "attendanceMarked": attendance_marked,
        "alreadyMarked": already_marked,
    })
