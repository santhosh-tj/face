import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { LoginForm } from "../components/auth/LoginForm";
import { ParticlesBg } from "../components/common/ParticlesBg";

export function LoginPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (user) {
    const path =
      user.role === "admin"
        ? "/admin"
        : user.role === "faculty"
        ? "/faculty"
        : "/student";
    return <Navigate to={path} replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-indigo-100 relative overflow-hidden">
      <ParticlesBg />
      <div className="relative z-10 w-full px-4">
        <LoginForm />
      </div>
    </div>
  );
}
