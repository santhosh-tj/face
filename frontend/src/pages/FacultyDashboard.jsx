import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { facultyApi } from "../api/client";

export function FacultyDashboard() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    facultyApi
      .listSessions()
      .then(({ data }) => setSessions(data.sessions || []))
      .catch(() => setSessions([]))
      .finally(() => setLoading(false));
  }, []);

  const activeSessions = sessions.filter((s) => !s.endTime);
  const todaySessions = sessions.filter((s) => {
    const d =
      s.startTime?.slice?.(0, 10) || new Date().toISOString().slice(0, 10);
    return d === new Date().toISOString().slice(0, 10);
  });

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Faculty Dashboard"
          subtitle="Start attendance and view sessions"
        />
        <div className="p-6">
          <div className="mb-6">
            <Link to="/faculty/session">
              <Button className="text-lg px-6 py-3">Start Attendance</Button>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            <Card>
              <p className="text-sm text-gray-500">Active Sessions</p>
              <p className="text-2xl font-bold text-primary-600">
                {activeSessions.length}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Today's Sessions</p>
              <p className="text-2xl font-bold text-green-600">
                {todaySessions.length}
              </p>
            </Card>
            <Card>
              <p className="text-sm text-gray-500">Total Sessions</p>
              <p className="text-2xl font-bold text-gray-700">
                {sessions.length}
              </p>
            </Card>
          </div>
          <Card>
            <h3 className="font-semibold text-gray-800 mb-4">
              Recent Sessions
            </h3>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2">Class</th>
                      <th className="text-left py-2">Subject</th>
                      <th className="text-left py-2">Mode</th>
                      <th className="text-left py-2">Started</th>
                      <th className="text-right py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.slice(0, 10).map((s) => (
                      <tr key={s.id} className="border-b border-gray-100">
                        <td className="py-2">{s.class}</td>
                        <td className="py-2">{s.subject}</td>
                        <td className="py-2">{s.mode || "webcam"}</td>
                        <td className="py-2">
                          {s.startTime
                            ? new Date(s.startTime).toLocaleString()
                            : "—"}
                        </td>
                        <td className="py-2 text-right">
                          {!s.endTime && (
                            <Link to={`/faculty/live/${s.sessionId || s.id}`}>
                              <Button
                                variant="secondary"
                                className="text-sm py-1 px-2"
                              >
                                Live
                              </Button>
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
