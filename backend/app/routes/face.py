from flask import Blueprint, request, jsonify
from app.extensions import get_mongo, require_auth
from app.models.session import Session
from app.services.face_service import FaceService
from app.services.attendance_service import mark_attendance
from app.services.geo_service import is_inside_geofence

bp = Blueprint("face", __name__)


@bp.route("/verify", methods=["POST"])
@require_auth(roles=["faculty", "student"])
def verify():
    """
    Accept image (file or base64). Optionally sessionId, lat, lng for mobile mode.
    Returns matched user or unknown. If sessionId provided and matched, can auto-mark attendance (optional).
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
            import base64
            image_bytes = base64.b64decode(b64)

    if not image_bytes:
        return jsonify({"error": "Image required (file or base64)"}), 400

    session_id = request.form.get("sessionId") or (request.get_json() or {}).get("sessionId")
    lat = request.form.get("lat") or (request.get_json() or {}).get("lat")
    lng = request.form.get("lng") or (request.get_json() or {}).get("lng")
    auto_mark = request.form.get("autoMark") or (request.get_json() or {}).get("autoMark", True)

    face_service = FaceService(db)
    result = face_service.verify(image_bytes)
    if not result.get("matched"):
        return jsonify({"matched": False, "error": result.get("error", "No face detected")})

    user = result["user"]
    student_id = user["id"]
    student_name = user.get("name", "")

    # If mobile mode and session provided, check GPS
    if session_id and lat is not None and lng is not None:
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

    # Optionally mark attendance
    attendance_marked = False
    already_marked = False
    if session_id and auto_mark:
        session = Session.collection(db).find_one({"sessionId": session_id})
        if session:
            subject = session.get("subject", "")
            class_name = session.get("class", "")
            mode = session.get("mode", "webcam")
            success, msg = mark_attendance(db, session_id, student_id, student_name, subject, class_name, mode)
            attendance_marked = success
            already_marked = msg == "Already marked"

    return jsonify({
        "matched": True,
        "user": user,
        "attendanceMarked": attendance_marked,
        "alreadyMarked": already_marked,
    })
