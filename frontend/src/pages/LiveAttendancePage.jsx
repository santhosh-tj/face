import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { WebcamFeed } from "../components/webcam/WebcamFeed";
import { FaceOverlay } from "../components/webcam/FaceOverlay";

import { LiveCount } from "../components/webcam/LiveCount";
import { useWebcam } from "../hooks/useWebcam";
import { facultyApi } from "../api/client";
import { faceApi } from "../api/client";

const SCAN_INTERVAL_MS = 2000;
const STATUS_MARKED = "marked";
const STATUS_ALREADY = "already";
const STATUS_UNKNOWN = "unknown";
const STATUS_RECOGNIZING = "recognizing";

export function LiveAttendancePage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const {
    start,
    stop,
    captureBase64,
    error: webcamError,
    ready,
  } = useWebcam(videoRef);

  const [session, setSession] = useState(null);
  const [presentCount, setPresentCount] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [recent, setRecent] = useState([]);
  const [overlayFaces, setOverlayFaces] = useState([]);
  const [scanning, setScanning] = useState(false);
  const [ended, setEnded] = useState(false);
  const [timerStart, setTimerStart] = useState(null);
  const intervalRef = useRef(null);

  const loadSession = useCallback(() => {
    facultyApi
      .getSession(sessionId)
      .then(({ data }) => {
        setSession(data.session);
        setPresentCount(data.session?.presentCount ?? 0);
        setTotalStudents(data.session?.totalStudents ?? 0);
        setTimerStart(
          data.session?.startTime
            ? new Date(data.session.startTime).getTime()
            : Date.now()
        );
      })
      .catch(() => navigate("/faculty"));
  }, [sessionId, navigate]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const scanFrame = useCallback(async () => {
    if (!sessionId || scanning || ended) return;
    const base64 = await captureBase64();
    if (!base64) return;
    setScanning(true);
    // Removed placeholder box push - waiting for API result instead
    try {
      const { data } = await faceApi.verifyPayload({
        image: base64,
        sessionId,
        autoMark: true,
      });
      setOverlayFaces((prev) =>
        prev.filter((f) => f.status !== STATUS_RECOGNIZING)
      );
      if (data.matched && data.user) {
        const status = data.alreadyMarked
          ? STATUS_ALREADY
          : data.attendanceMarked
          ? STATUS_MARKED
          : STATUS_RECOGNIZING;
        
        // Calculate scaling factors
        const videoEl = videoRef.current;
        let finalBox = { x: 100, y: 100, w: 120, h: 150 };
        
        if (data.bbox && videoEl) {
          const { x, y, w, h } = data.bbox;
          // Capture resolution is usually videoWidth/Height
          const captureW = videoEl.videoWidth || 640;
          const captureH = videoEl.videoHeight || 480;
          // Display resolution
          const displayW = videoEl.clientWidth || 640;
          const displayH = videoEl.clientHeight || 480;
          
          const scaleX = displayW / captureW;
          const scaleY = displayH / captureH;
          
          // Mirroring: Flip X coordinate
          // If face x is at 100 in 640 width (from left)
          // on mirrored screen it should be at: displayW - (100 * scaleX) - (w * scaleX)
          const scaledW = w * scaleX;
          const scaledH = h * scaleY;
          const scaledX = displayW - (x * scaleX) - scaledW;
          const scaledY = y * scaleY;
          
          finalBox = { x: scaledX, y: scaledY, w: scaledW, h: scaledH };
        }
          
        setOverlayFaces((prev) => [
          ...prev,
          {
            name: data.user.name,
            id: data.user.rollNo,
            // id: data.user.rollNo, // Add Roll No
            status,
            emotion: data.emotion,
            x: finalBox.x,
            y: finalBox.y,
            width: finalBox.w,
            height: finalBox.h,
          },
        ]);
        if (data.attendanceMarked) {
          setPresentCount((c) => c + 1);
          setRecent((r) => [{ name: data.user.name }, ...r].slice(0, 10));
        }
        setTimeout(
          () =>
            setOverlayFaces((prev) =>
              prev.filter((f) => f.name !== data.user.name)
            ),
          3000
        );
      } else {
        // Calculate scaling factors for unknown face
        const videoEl = videoRef.current;
        let finalBox = { x: 100, y: 100, w: 120, h: 150 };
        
        if (data.bbox && videoEl) {
          const { x, y, w, h } = data.bbox;
          const captureW = videoEl.videoWidth || 640;
          const captureH = videoEl.videoHeight || 480;
          const displayW = videoEl.clientWidth || 640;
          const displayH = videoEl.clientHeight || 480;
          
          const scaleX = displayW / captureW;
          const scaleY = displayH / captureH;
          
          const scaledW = w * scaleX;
          const scaledH = h * scaleY;
          const scaledX = displayW - (x * scaleX) - scaledW;
          const scaledY = y * scaleY;
          
          finalBox = { x: scaledX, y: scaledY, w: scaledW, h: scaledH };
        }
        
        setOverlayFaces((prev) => [
          ...prev,
          {
            name: "Unknown",
            emotion: data.emotion,
            status: STATUS_UNKNOWN,
            x: finalBox.x,
            y: finalBox.y,
            width: finalBox.w,
            height: finalBox.h,
          },
        ]);
        setTimeout(
          () =>
            setOverlayFaces((prev) => prev.filter((f) => f.name !== "Unknown")),
          2000
        );
      }
    } catch (_) {
      setOverlayFaces((prev) =>
        prev.filter((f) => f.status !== STATUS_RECOGNIZING)
      );
    } finally {
      setScanning(false);
    }
  }, [sessionId, captureBase64, scanning, ended]);

  useEffect(() => {
    if (!ready || !sessionId || ended || session?.mode === "mobile") return;
    intervalRef.current = setInterval(scanFrame, SCAN_INTERVAL_MS);
    return () => clearInterval(intervalRef.current);
  }, [ready, sessionId, ended, scanFrame, session?.mode]);

  useEffect(() => {
    if (session?.mode === "mobile") return;
    start();
    return () => {
      stop();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [sessionId, session?.mode]);

  const handleEndSession = async () => {
    if (!confirm("End this session?")) return;
    try {
      await facultyApi.endSession(sessionId);
      setEnded(true);
      stop();
      if (intervalRef.current) clearInterval(intervalRef.current);
      navigate("/faculty");
    } catch (err) {
      alert(err.response?.data?.error || "Failed to end session");
    }
  };

  const elapsed = timerStart ? Math.floor((Date.now() - timerStart) / 1000) : 0;
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header
          title="Live Attendance"
          subtitle={`${session?.class} – ${session?.subject}`}
        />
        <div className="p-6 flex flex-col lg:flex-row gap-6">
          <div className="flex-1 flex flex-col">
            <Card className="relative overflow-hidden p-0">
              <div className="relative w-full" style={{ aspectRatio: "4/3" }}>
                {session?.mode === "mobile" ? (
                  <div className="absolute inset-0 bg-gray-900 flex flex-col items-center justify-center text-white p-6 text-center">
                    <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4 animate-pulse">
                      <span className="text-2xl">📱</span>
                    </div>
                    <h3 className="text-xl font-bold mb-2">Mobile + GPS Mode Active</h3>
                    <p className="text-gray-300 max-w-xs">
                      Students can mark attendance using their mobile devices within the designated area.
                    </p>
                    <div className="mt-4 text-sm text-gray-400">
                      Monitoring live updates...
                    </div>
                  </div>
                ) : (
                  <>
                    <WebcamFeed
                      videoRef={videoRef}
                      className="absolute inset-0 w-full h-full"
                    />
                    <FaceOverlay faces={overlayFaces} />

                    {webcamError && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-white">
                        <p>{webcamError}</p>
                      </div>
                    )}
                    {!ready && !webcamError && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                        <p>Starting camera...</p>
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="absolute top-2 left-2 bg-black/60 text-white px-2 py-1 rounded text-sm">
                Session timer: {String(mins).padStart(2, "0")}:
                {String(secs).padStart(2, "0")}
              </div>
            </Card>
            <div className="mt-4 flex gap-2">
              <Button
                variant="danger"
                onClick={handleEndSession}
                disabled={ended}
              >
                {ended ? "Ended" : "End Session"}
              </Button>
            </div>
          </div>
          <div className="w-full lg:w-80 flex-shrink-0">
            <LiveCount
              present={presentCount}
              total={totalStudents}
              recent={recent}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
