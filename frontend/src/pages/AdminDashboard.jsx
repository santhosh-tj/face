import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { adminApi } from "../api/client";

export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .reports()
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title="Admin Dashboard" subtitle="Overview and quick actions" />
        <div className="p-6 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card>
              <p className="text-sm text-gray-500">Total Faculty</p>
              <p className="text-2xl font-bold text-primary-600">
                {loading ? "—" : stats?.totalFaculty ?? 0}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Total Students</p>
              <p className="text-2xl font-bold text-primary-600">
                {loading ? "—" : stats?.totalStudents ?? 0}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Today's Attendance</p>
              <p className="text-2xl font-bold text-green-600">
                {loading ? "—" : stats?.todayAttendance ?? 0}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Mobile + GPS Mode</p>
              <p
                className={`text-lg font-semibold ${
                  stats?.mobileGpsEnabled ? "text-green-600" : "text-amber-600"
                }`}
              >
                {loading ? "—" : stats?.mobileGpsEnabled ? "ON" : "OFF"}
              </p>
            </Card>
          </div>
          <Card>
            <h3 className="font-semibold text-gray-800 mb-4">Quick Actions</h3>
            <div className="flex flex-wrap gap-3">
              <Link to="/admin/faculty">
                <Button>Manage Faculty</Button>
              </Link>
              <Link to="/admin/students">
                <Button>Manage Students</Button>
              </Link>
              <Link to="/admin/reports">
                <Button variant="secondary">View Reports</Button>
              </Link>
              <Link to="/admin/settings">
                <Button variant="secondary">Settings</Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
