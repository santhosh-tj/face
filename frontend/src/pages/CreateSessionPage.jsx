import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { Input } from "../components/common/Input";
import { facultyApi } from "../api/client";
import { adminApi } from "../api/client";

export function CreateSessionPage() {
  const [classVal, setClassVal] = useState("");
  const [subject, setSubject] = useState("");
  const [mode, setMode] = useState("webcam");
  const [gpsRadius, setGpsRadius] = useState(50);
  const [mobileEnabled, setMobileEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    adminApi
      .getSettings()
      .then(({ data }) => setMobileEnabled(data.mobileGpsEnabled ?? false))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = { class: classVal, subject, mode };
      if (mode === "mobile") {
        payload.gpsRadius = gpsRadius;
        payload.gpsLocation = { lat: 0, lng: 0 };
      }
      const { data } = await facultyApi.createSession(payload);
      navigate(`/faculty/live/${data.session.sessionId}`);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create session");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Create Attendance Session"
          subtitle="Select class, subject, and mode"
        />
        <div className="p-6">
          <Card className="max-w-lg">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Class"
                value={classVal}
                onChange={(e) => setClassVal(e.target.value)}
                placeholder="e.g. CS-A"
                required
              />
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Data Structures"
                required
              />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mode
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mode"
                      value="webcam"
                      checked={mode === "webcam"}
                      onChange={() => setMode("webcam")}
                      className="rounded-full"
                    />
                    <span>Classroom Webcam (Default)</span>
                  </label>
                  <label
                    className={`flex items-center gap-2 cursor-pointer ${
                      !mobileEnabled ? "opacity-50" : ""
                    }`}
                  >
                    <input
                      type="radio"
                      name="mode"
                      value="mobile"
                      checked={mode === "mobile"}
                      onChange={() => mobileEnabled && setMode("mobile")}
                      className="rounded-full"
                      disabled={!mobileEnabled}
                    />
                    <span>Mobile + GPS</span>
                  </label>
                </div>
                {!mobileEnabled && (
                  <p className="text-xs text-amber-600 mt-1">
                    Mobile + GPS is disabled by admin.
                  </p>
                )}
              </div>
              {mode === "mobile" && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Radius (meters)
                  </label>
                  <input
                    type="range"
                    min="30"
                    max="100"
                    value={gpsRadius}
                    onChange={(e) => setGpsRadius(Number(e.target.value))}
                    className="w-full"
                  />
                  <span className="text-sm text-gray-500">{gpsRadius}m</span>
                </div>
              )}
              {error && <p className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Start Session"}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
}
