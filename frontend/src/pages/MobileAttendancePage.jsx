import { useState, useEffect, useRef } from "react";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { useWebcam } from "../hooks/useWebcam";
import { useGeolocation } from "../hooks/useGeolocation";
import { sessionsApi } from "../api/client";
import { faceApi } from "../api/client";

export function MobileAttendancePage() {
  const videoRef = useRef(null);
  const {
    start,
    stop,
    captureBase64,
    ready,
    error: webcamError,
  } = useWebcam(videoRef);
  const {
    position,
    error: geoError,
    loading: geoLoading,
    getPosition,
  } = useGeolocation();

  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [step, setStep] = useState("session");

  useEffect(() => {
    sessionsApi
      .active()
      .then(({ data }) => setSessions(data.sessions || []))
      .catch(() => setSessions([]));
  }, []);

  useEffect(() => {
    if (step === "camera") {
      start();
      getPosition();
    }
    return () => stop();
  }, [step]);

  const handleMarkAttendance = async () => {
    if (!selectedSessionId) return;
    setResult(null);
    setLoading(true);
    try {
      if (!position) getPosition();
      const base64 = await captureBase64();
      if (!base64) {
        setResult({ success: false, error: "Could not capture face" });
        setLoading(false);
        return;
      }
      const payload = {
        image: base64,
        sessionId: selectedSessionId,
        autoMark: true,
      };
      if (position) payload.lat = position.lat;
      if (position) payload.lng = position.lng;
      const { data } = await faceApi.verifyPayload(payload);
      if (data.matched && data.attendanceMarked) {
        setResult({ success: true, name: data.user?.name });
      } else if (data.matched && data.alreadyMarked) {
        setResult({
          success: true,
          alreadyMarked: true,
          name: data.user?.name,
        });
      } else if (data.matched && data.error) {
        setResult({ success: false, error: data.error });
      } else {
        setResult({ success: false, error: "Face not recognized" });
      }
    } catch (err) {
      setResult({
        success: false,
        error: err.response?.data?.error || "Request failed",
      });
    } finally {
      setLoading(false);
    }
  };

  const mobileSessions = sessions.filter((s) => s.mode === "mobile");

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title="Mobile Attendance" subtitle="Camera + GPS mode" />
        <div className="p-6 max-w-lg mx-auto w-full space-y-6">
          {step === "session" && (
            <Card>
              <h3 className="font-semibold text-gray-800 mb-4">
                Select active session
              </h3>
              {mobileSessions.length === 0 ? (
                <p className="text-gray-500">
                  No active Mobile + GPS sessions.
                </p>
              ) : (
                <div className="space-y-2">
                  {mobileSessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedSessionId(s.sessionId || s.id);
                        setStep("camera");
                      }}
                      className="w-full text-left px-4 py-3 rounded-lg border border-gray-200 hover:bg-primary-50 hover:border-primary-300"
                    >
                      <span className="font-medium">
                        {s.class} – {s.subject}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          )}

          {step === "camera" && (
            <>
              <Card>
                <p className="text-sm text-gray-600 mb-2">
                  Allow camera and location, then capture.
                </p>
                <div
                  className="relative rounded-lg overflow-hidden bg-black mb-4"
                  style={{ aspectRatio: "4/3" }}
                >
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{ transform: "scaleX(-1)" }}
                  />
                  {webcamError && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-white">
                      <p>{webcamError}</p>
                    </div>
                  )}
                </div>
                {geoError && (
                  <p className="text-amber-600 text-sm mb-2">
                    Location: {geoError}
                  </p>
                )}
                {position && (
                  <p className="text-green-600 text-sm mb-2">Location OK</p>
                )}
                {!position && !geoError && step === "camera" && (
                  <p className="text-amber-600 text-sm mb-2">
                    Allow location for GPS mode.
                  </p>
                )}
                <Button
                  onClick={handleMarkAttendance}
                  disabled={loading}
                  className="w-full"
                >
                  {loading ? "Verifying..." : "Mark Attendance"}
                </Button>
                <Button
                  variant="secondary"
                  className="w-full mt-2"
                  onClick={() => setStep("session")}
                >
                  Back
                </Button>
              </Card>

              {result && (
                <Card
                  className={
                    result.success
                      ? "border-green-500 bg-green-50"
                      : "border-red-500 bg-red-50"
                  }
                >
                  {result.success ? (
                    <>
                      <p className="text-green-700 font-semibold">
                        Attendance marked
                      </p>
                      {result.alreadyMarked && (
                        <p className="text-amber-700 text-sm">
                          Already marked for this session.
                        </p>
                      )}
                      {result.name && (
                        <p className="text-gray-700">{result.name}</p>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-red-700 font-semibold">Failed</p>
                      <p className="text-red-600 text-sm">{result.error}</p>
                    </>
                  )}
                </Card>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
