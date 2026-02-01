import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./contexts/AuthContext";
import { ProtectedRoute } from "./routes/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { FacultyDashboard } from "./pages/FacultyDashboard";
import { StudentDashboard } from "./pages/StudentDashboard";
import { CreateSessionPage } from "./pages/CreateSessionPage";
import { LiveAttendancePage } from "./pages/LiveAttendancePage";
import { ManageFacultyPage } from "./pages/ManageFacultyPage";
import { ManageStudentsPage } from "./pages/ManageStudentsPage";
import { AdminReportsPage } from "./pages/AdminReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { FacultyReportsPage } from "./pages/FacultyReportsPage";
import { RegisterFacePage } from "./pages/RegisterFacePage";
import { AttendanceHistoryPage } from "./pages/AttendanceHistoryPage";
import { MobileAttendancePage } from "./pages/MobileAttendancePage";

function App() {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculty"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ManageFacultyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <ManageStudentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <AdminReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={["admin"]}>
            <SettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/session"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <CreateSessionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/live/:sessionId"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <LiveAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/reports"
        element={
          <ProtectedRoute allowedRoles={["faculty"]}>
            <FacultyReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/register-face"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <RegisterFacePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/history"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <AttendanceHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/mobile-attendance"
        element={
          <ProtectedRoute allowedRoles={["student"]}>
            <MobileAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          user ? (
            <Navigate
              to={
                user.role === "admin"
                  ? "/admin"
                  : user.role === "faculty"
                  ? "/faculty"
                  : "/student"
              }
              replace
            />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
