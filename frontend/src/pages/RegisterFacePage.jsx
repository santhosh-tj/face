import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { Button } from "../components/common/Button";
import { useWebcam } from "../hooks/useWebcam";
import { authApi } from "../api/client";
import { useAuth } from "../contexts/AuthContext";

export function RegisterFacePage() {
  const videoRef = useRef(null);
  const {
    start,
    stop,
    captureBase64,
    error: webcamError,
    ready,
  } = useWebcam(videoRef);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  useEffect(() => {
    if (user?.faceRegistered) {
      navigate("/student");
      return;
    }
    start();
    return () => stop();
  }, [user?.faceRegistered, navigate]);

  const handleCapture = async () => {
    setError("");
    setLoading(true);
    try {
      const base64 = await captureBase64();
      if (!base64) {
        setError("Could not capture image");
        setLoading(false);
        return;
      }
      await authApi.registerFaceBase64(base64);
      setSuccess(true);
      updateUser({ ...user, faceRegistered: true });
      setTimeout(() => navigate("/student"), 2000);
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (user?.faceRegistered) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title="Register Face" subtitle="Capture once for attendance" />
        <div className="p-6 flex-1 flex items-center justify-center">
          <Card className="max-w-lg w-full">
            {success ? (
              <div className="text-center py-8">
                <p className="text-green-600 font-semibold text-lg">
                  Face registered successfully
                </p>
                <p className="text-gray-500 mt-2">Redirecting...</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  Position your face in the frame and click Capture.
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
                {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
                <Button
                  onClick={handleCapture}
                  disabled={loading || !ready}
                  className="w-full"
                >
                  {loading ? "Registering..." : "Capture & Register"}
                </Button>
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
