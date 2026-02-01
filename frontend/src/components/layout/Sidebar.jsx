import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../common/Button";

const adminLinks = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/faculty", label: "Manage Faculty" },
  { to: "/admin/students", label: "Manage Students" },
  { to: "/admin/reports", label: "Reports" },
  { to: "/admin/settings", label: "Settings" },
];

const facultyLinks = [
  { to: "/faculty", label: "Dashboard" },
  { to: "/faculty/session", label: "Create Session" },
  { to: "/faculty/reports", label: "Reports" },
];

const studentLinks = [
  { to: "/student", label: "Dashboard" },
  { to: "/student/register-face", label: "Register Face" },
  { to: "/student/history", label: "Attendance History" },
  { to: "/student/mobile-attendance", label: "Mobile Attendance" },
];

export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links =
    user?.role === "admin"
      ? adminLinks
      : user?.role === "faculty"
      ? facultyLinks
      : studentLinks;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="w-64 min-h-screen bg-white border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-100">
        <h2 className="font-display font-bold text-primary-700">
          Face Attendance
        </h2>
        <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {links.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `block px-3 py-2 rounded-lg text-sm font-medium transition ${
                isActive
                  ? "bg-primary-100 text-primary-700"
                  : "text-gray-600 hover:bg-gray-100"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-2 border-t border-gray-100">
        <Button variant="secondary" className="w-full" onClick={handleLogout}>
          Logout
        </Button>
      </div>
    </aside>
  );
}
