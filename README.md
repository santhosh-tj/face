# Face Recognition Attendance System (Multi-Mode)

Multi-mode face recognition attendance with roles: Admin, Faculty, Student.  
**Mode 1:** Classroom Webcam (default). **Mode 2:** Mobile + GPS (optional).

## Prerequisites

- **Python 3.10** (recommended; 3.9+ supported)
- **Node.js 18+** and npm
- **MongoDB 6.x** (local or Atlas)
- **Git**

## Tech Stack

| Layer    | Technology                                                                        |
| -------- | --------------------------------------------------------------------------------- |
| Frontend | React 18, Vite 5, Tailwind CSS 3.4, Axios, React Router DOM 6, @tsparticles/react |
| Backend  | Python 3.10, Flask 2.3, PyJWT, bcrypt, pymongo                                    |
| Face     | DeepFace (ArcFace), OpenCV, MediaPipe                                             |
| DB       | MongoDB                                                                           |
| Storage  | Supabase (face images only)                                                       |

---

## Backend Setup

### 1. Create virtual environment and install dependencies

```bash
cd face-attendance-system/backend
python -m venv venv
```

**Windows (PowerShell):**

```powershell
.\venv\Scripts\Activate.ps1
```

**Windows (CMD):**

```cmd
venv\Scripts\activate.bat
```

**Linux/macOS:**

```bash
source venv/bin/activate
```

```bash
pip install -r requirements.txt
```

Installation can take 5–10 minutes (TensorFlow/DeepFace). If you see `ModuleNotFoundError` for `flask` or `bcrypt`, the venv was not active when you ran `pip`—activate it and run `pip install -r requirements.txt` again.

### 2. Environment variables

Copy `.env.example` to `.env` and set:

```env
MONGO_URI=mongodb://localhost:27017/
DATABASE_NAME=face_attendance_system
JWT_SECRET=your-secret-key-change-in-production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_BUCKET_NAME=face-images
FLASK_ENV=development
PORT=5000
```

### 3. Seed admin user (first run)

```bash
python -m scripts.seed_admin
```

Default admin: **admin@example.com** / **admin123**

### 4. Run backend

```bash
python run.py
```

Backend runs at **http://localhost:5000**.

---

## Frontend Setup

### 1. Install dependencies

```bash
cd face-attendance-system/frontend
npm install
```

### 2. Environment

Create `.env` in `frontend/`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Run frontend

```bash
npm run dev
```

Frontend runs at **http://localhost:3000**.

---

## First Use

1. **Login** as admin (admin@example.com / admin123).
2. **Admin:** Create faculty and students (Manage Faculty, Manage Students).
3. **Admin:** Enable “Mobile + GPS” in Settings if needed.
4. **Faculty:** Create session (Create Session → class, subject, mode → Start Session).
5. **Faculty:** Live Attendance opens; webcam runs and marks students by face.
6. **Student:** Register face once (Register Face), then attend via classroom webcam or Mobile Attendance (if mode is Mobile + GPS).

---

## Project Structure

```
face-attendance-system/
├── backend/
│   ├── app/
│   │   ├── config.py, extensions.py
│   │   ├── models/          # User, Session, Attendance
│   │   ├── routes/           # auth, admin, faculty, student, sessions, attendance, face
│   │   ├── services/         # face_service, supabase_storage, geo_service, attendance_service
│   │   └── middleware/
│   ├── scripts/seed_admin.py
│   ├── requirements.txt
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── api/              # Axios client and API helpers
│   │   ├── components/       # common, layout, auth, admin, faculty, student, webcam
│   │   ├── contexts/         # AuthContext
│   │   ├── hooks/            # useWebcam, useGeolocation
│   │   ├── pages/            # Role-based pages
│   │   └── routes/           # ProtectedRoute
│   └── package.json
└── README.md
```

---

## Backend Requirements (versions)

- Flask==2.3.3, Flask-CORS==4.0.0, python-dotenv==1.0.0
- PyJWT==2.8.0, bcrypt==4.0.1, pymongo==4.6.1, werkzeug==2.3.7
- deepface==0.0.92, opencv-python==4.8.1.78, numpy==1.26.4, scipy==1.11.3, Pillow==10.2.0, imageio==2.31.6, mediapipe==0.10.9
- supabase==2.4.0, storage3==0.7.4, postgrest==0.16.4
- requests==2.31.0, python-multipart==0.0.6

---

## API Overview

| Method    | Route                         | Role                  | Purpose                                    |
| --------- | ----------------------------- | --------------------- | ------------------------------------------ |
| POST      | /api/auth/login               | -                     | Login                                      |
| POST      | /api/auth/register-face       | Student/Faculty       | Register own face                          |
| GET/POST  | /api/admin/faculty            | Admin                 | CRUD faculty                               |
| GET/POST  | /api/admin/students           | Admin                 | CRUD students                              |
| GET/PATCH | /api/admin/settings           | Admin                 | Toggle Mobile+GPS                          |
| POST      | /api/faculty/sessions         | Faculty               | Create session                             |
| GET       | /api/faculty/sessions         | Faculty               | List sessions                              |
| POST      | /api/faculty/sessions/:id/end | Faculty               | End session                                |
| POST      | /api/face/verify              | Faculty/Student       | Verify face (optional sessionId, lat, lng) |
| GET       | /api/attendance               | Admin/Faculty/Student | List attendance                            |
| POST      | /api/attendance/mark          | Faculty/Student       | Mark attendance                            |
| GET       | /api/student/me               | Student               | Profile and stats                          |
| POST      | /api/student/register-face    | Faculty               | Register student face                      |

---

## Notes

- **One face per user:** Registration is blocked if the user already has a face or if the face matches another user.
- **Attendance once per session:** Same student is not marked twice in one session.
- **Mobile + GPS:** Admin must enable it; faculty sets GPS location and radius when creating a mobile session.
