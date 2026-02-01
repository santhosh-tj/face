import { useState, useEffect } from "react";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { attendanceApi } from "../api/client";

export function AdminReportsPage() {
  const [attendances, setAttendances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const load = () => {
    const params = {};
    if (dateFrom) params.dateFrom = dateFrom;
    if (dateTo) params.dateTo = dateTo;
    attendanceApi
      .list(params)
      .then(({ data }) => setAttendances(data.attendances || []))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [dateFrom, dateTo]);

  const exportCsv = () => {
    const headers = ["Date", "Time", "Student", "Subject", "Class", "Mode"];
    const rows = attendances.map((a) => [
      a.date,
      a.time,
      a.studentName,
      a.subject,
      a.class,
      a.mode,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${dateFrom || "all"}-${dateTo || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title="Reports" subtitle="Attendance overview and export" />
        <div className="p-6">
          <div className="flex flex-wrap gap-4 mb-4 items-end">
            <div>
              <label className="block text-sm text-gray-600">From</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="border rounded px-2 py-1"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600">To</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="border rounded px-2 py-1"
              />
            </div>
            <button
              onClick={load}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              Apply
            </button>
            <button
              onClick={exportCsv}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Export CSV
            </button>
          </div>
          <Card>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2">Date</th>
                      <th className="text-left py-2">Time</th>
                      <th className="text-left py-2">Student</th>
                      <th className="text-left py-2">Subject</th>
                      <th className="text-left py-2">Class</th>
                      <th className="text-left py-2">Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendances.map((a) => (
                      <tr key={a.id} className="border-b border-gray-100">
                        <td className="py-2">{a.date}</td>
                        <td className="py-2">{a.time}</td>
                        <td className="py-2">{a.studentName}</td>
                        <td className="py-2">{a.subject}</td>
                        <td className="py-2">{a.class}</td>
                        <td className="py-2">{a.mode || "webcam"}</td>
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
