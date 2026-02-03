import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Card } from "../components/common/Card";
import { useAuth } from "../contexts/AuthContext";
import FaceCaptureComponent from "../components/FaceCaptureComponent";

export function RegisterFacePage() {
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  useEffect(() => {
    if (user?.faceRegistered) {
      navigate("/student");
    }
  }, [user?.faceRegistered, navigate]);

  const handleComplete = (data) => {
    console.log("Registration completed:", data);
    setSuccess(true);
    updateUser({ ...user, faceRegistered: true });
    setTimeout(() => navigate("/student"), 2500);
  };

  const handleError = (err) => {
    console.error("Registration error:", err);
    const errorMessage = err.response?.data?.error || 
                        err.message || 
                        "Registration failed. Please try again.";
    setError(errorMessage);
  };

  if (user?.faceRegistered) return null;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header 
          title="Register Your Face" 
          subtitle="We'll capture 50 images for accurate recognition" 
        />
        <div className="p-6 flex-1">
          <Card className="max-w-4xl mx-auto">
            {success ? (
              <div className="text-center py-12">
                <div className="mb-6">
                  <div className="w-20 h-20 mx-auto bg-gradient-to-r from-green-400 to-green-600 rounded-full flex items-center justify-center">
                    <svg
                      className="w-12 h-12 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={3}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">
                  Registration Successful!
                </h2>
                <p className="text-gray-400">
                  Your face has been registered. Redirecting to dashboard...
                </p>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h3 className="text-xl font-semibold text-white mb-4">
                    Face Registration Instructions
                  </h3>
                  <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-lg p-4">
                    <ul className="space-y-2 text-sm text-gray-300">
                      <li className="flex items-start">
                        <span className="text-green-400 mr-3 text-lg">✓</span>
                        <span>Position your face in the center of the frame</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-400 mr-3 text-lg">✓</span>
                        <span>Ensure good lighting - avoid shadows on your face</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-400 mr-3 text-lg">✓</span>
                        <span>Remove hats, glasses, or face coverings</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-400 mr-3 text-lg">✓</span>
                        <span>Move your head slightly during capture for variety</span>
                      </li>
                      <li className="flex items-start">
                        <span className="text-green-400 mr-3 text-lg">✓</span>
                        <span>50 images will be captured automatically</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {error && (
                  <div className="mb-4 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg">
                    <div className="flex items-center">
                      <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                      {error}
                    </div>
                  </div>
                )}

                <FaceCaptureComponent
                  numImages={50}
                  onComplete={handleComplete}
                  onError={handleError}
                />
              </>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}