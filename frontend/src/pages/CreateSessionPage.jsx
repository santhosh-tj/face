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
        if (!window.sessionLocation) {
          setError("Please define session location first");
          setLoading(false);
          return;
        }
        payload.gpsRadius = gpsRadius;
        payload.gpsLocation = window.sessionLocation;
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
                <div className="space-y-3 p-3 bg-gray-50 rounded border">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Session Location
                    </label>
                    <div className="flex items-center gap-2">
                      <Button 
                        type="button" 
                        variant="secondary" 
                        size="sm"
                        onClick={() => {
                          if (!navigator.geolocation) {
                            alert("Geolocation is not supported by your browser");
                            return;
                          }
                          setLoading(true);
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              window.sessionLocation = {
                                lat: pos.coords.latitude,
                                lng: pos.coords.longitude
                              };
                              alert(`Location captured: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
                              setLoading(false);
                            },
                            (err) => {
                              alert("Error getting location: " + err.message);
                              setLoading(false);
                            }
                          );
                        }}
                      >
                        📍 Set Current Location
                      </Button>
                      <span className="text-xs text-gray-500">
                        {window.sessionLocation ? "Location Set ✅" : "Required"}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Allowed Radius (meters)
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
