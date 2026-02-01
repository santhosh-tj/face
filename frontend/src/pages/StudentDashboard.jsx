import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { studentApi } from "../api/client";

export function StudentDashboard() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .me()
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const totalAttended = user?.attendanceStats?.totalAttended ?? 0;
  const faceRegistered = user?.faceRegistered ?? false;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Student Dashboard"
          subtitle="Attendance and face registration"
        />
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <p className="text-sm text-gray-500">Attendance Count</p>
              <p className="text-2xl font-bold text-primary-600">
                {loading ? "—" : totalAttended}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Total sessions marked present
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Face Registration</p>
              <p
                className={`text-lg font-semibold ${
                  faceRegistered ? "text-green-600" : "text-amber-600"
                }`}
              >
                {loading
                  ? "—"
                  : faceRegistered
                  ? "Registered"
                  : "Not Registered"}
              </p>
              {!faceRegistered && (
                <Link to="/student/register-face">
                  <Button className="mt-2 text-sm">Register Face</Button>
                </Link>
              )}
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Today</p>
              <p className="text-lg font-semibold text-gray-700">
                View history for details
              </p>
              <Link to="/student/history">
                <Button variant="secondary" className="mt-2 text-sm">
                  History
                </Button>
              </Link>
            </Card>
          </div>
          <Card>
            <h3 className="font-semibold text-gray-800 mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              {!faceRegistered && (
                <Link to="/student/register-face">
                  <Button>Register Face</Button>
                </Link>
              )}
              <Link to="/student/history">
                <Button variant="secondary">Attendance History</Button>
              </Link>
              <Link to="/student/mobile-attendance">
                <Button variant="secondary">Mobile Attendance (GPS)</Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
