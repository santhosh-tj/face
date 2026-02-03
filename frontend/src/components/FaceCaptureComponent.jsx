import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import './FaceCaptureComponent.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const FaceCaptureComponent = ({ onComplete, onError, numImages = 50 }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [sessionId, setSessionId] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(numImages);
  const [message, setMessage] = useState('');
  const [faceDetected, setFaceDetected] = useState(false);
  const [bbox, setBbox] = useState(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
      setMessage('Error: Unable to access camera');
      if (onError) onError(err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const startRegistration = async () => {
    try {
      setMessage('Initializing registration...');
      
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API_URL}/face/register/start`,
        { numImages },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.data.success) {
        const newSessionId = response.data.sessionId;
        setSessionId(newSessionId);
        setTotal(response.data.numImages);
        setIsCapturing(true);
        setMessage('Registration started! Position your face in the frame');
        
        // Start capturing frames - pass sessionId directly to avoid stale closure
        startCaptureLoop(newSessionId);
      }
    } catch (error) {
      console.error('Error starting registration:', error);
      setMessage('Error: Failed to start registration');
      if (onError) onError(error);
    }
  };

  const startCaptureLoop = (activeSessionId) => {
    console.log('Starting capture loop with session:', activeSessionId);
    // Capture a frame every 300ms
    intervalRef.current = setInterval(() => {
      captureFrame(activeSessionId);
    }, 300);
  };

  const captureFrame = async (activeSessionId) => {
    const currentSessionId = activeSessionId || sessionId;
    if (!currentSessionId || !videoRef.current || !canvasRef.current) {
      console.log('Skipping frame capture:', { currentSessionId, video: !!videoRef.current, canvas: !!canvasRef.current });
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;

      try {
        const formData = new FormData();
        formData.append('image', blob, 'frame.jpg');
        formData.append('sessionId', currentSessionId);
        
        console.log('Sending frame with sessionId:', currentSessionId);

        const response = await axios.post(
          `${API_URL}/face/register/frame`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        if (response.data.success) {
          setProgress(response.data.progress);
          setTotal(response.data.total);
          setFaceDetected(true);
          setBbox(response.data.bbox);
          setMessage(`Captured ${response.data.progress}/${response.data.total} images`);

          // Check if we've captured enough
          if (response.data.progress >= response.data.total) {
            completeRegistration(currentSessionId);
          }
        } else {
          setFaceDetected(false);
          setBbox(null);
        }
      } catch (error) {
        console.error('Error capturing frame:', error);
      }
    }, 'image/jpeg', 0.95);
  };

  const completeRegistration = async (activeSessionId) => {
    const finalSessionId = activeSessionId || sessionId;
    console.log('Completing registration with sessionId:', finalSessionId);
    
    if (!finalSessionId) {
      console.error('No session ID available for completion');
      setMessage('Error: No active session');
      return;
    }
    
    try {
      // Stop capturing
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      setIsCapturing(false);
      setMessage('Processing images and generating embeddings...');

      const response = await axios.post(
        `${API_URL}/face/register/complete`,
        { sessionId: finalSessionId }
      );

      if (response.data.success) {
        setMessage('Registration completed successfully!');
        stopCamera();
        if (onComplete) onComplete(response.data);
      } else {
        setMessage(`Error: ${response.data.error}`);
        if (onError) onError(new Error(response.data.error));
      }
    } catch (error) {
      console.error('Error completing registration:', error);
      setMessage('Error: Failed to complete registration');
      if (onError) onError(error);
    }
  };

  const cancelRegistration = () => {
    stopCamera();
    setIsCapturing(false);
    setSessionId(null);
    setProgress(0);
    setMessage('Registration cancelled');
    // Don't call onError for user-initiated cancellation
  };

  // Draw bounding box on video overlay
  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    const drawOverlay = () => {
      if (!video.videoWidth || !video.videoHeight) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Clear canvas
      context.clearRect(0, 0, canvas.width, canvas.height);

      // Draw bounding box if face detected
      if (faceDetected && bbox) {
        context.strokeStyle = '#00ff00';
        context.lineWidth = 3;
        context.strokeRect(bbox.x, bbox.y, bbox.w, bbox.h);

        // Draw label
        context.fillStyle = '#00ff00';
        context.font = '16px Arial';
        context.fillText('Face Detected', bbox.x, bbox.y - 10);
      }

      // Draw progress
      if (isCapturing) {
        const percentage = Math.round((progress / total) * 100);
        context.fillStyle = 'rgba(0, 0, 0, 0.5)';
        context.fillRect(10, 10, 250, 50);
        
        context.fillStyle = '#ffffff';
        context.font = '18px Arial';
        context.fillText(`Capturing: ${progress}/${total} (${percentage}%)`, 20, 35);
        
        // Progress bar
        context.fillStyle = '#333';
        context.fillRect(10, 50, 250, 10);
        context.fillStyle = '#00ff00';
        context.fillRect(10, 50, (250 * progress) / total, 10);
      }

      requestAnimationFrame(drawOverlay);
    };

    drawOverlay();
  }, [faceDetected, bbox, progress, total, isCapturing]);

  return (
    <div className="face-capture-container">
      <div className="video-container">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="video-feed"
        />
        <canvas ref={canvasRef} className="video-overlay" />
      </div>

      <div className="controls">
        {!isCapturing && !sessionId && (
          <button onClick={startRegistration} className="btn-primary">
            Start Face Registration
          </button>
        )}
        
        {isCapturing && (
          <button onClick={cancelRegistration} className="btn-danger">
            Cancel
          </button>
        )}

        {message && (
          <div className={`message ${faceDetected ? 'success' : 'info'}`}>
            {message}
          </div>
        )}

        {!isCapturing && sessionId && (
          <div className="completion-message">
            ✓ Registration Complete!
          </div>
        )}
      </div>

      <div className="instructions">
        <h4>Instructions:</h4>
        <ul>
          <li>Position your face in the center of the frame</li>
          <li>Ensure good lighting - avoid shadows</li>
          <li>Move your head slightly during capture for variety</li>
          <li>Look directly at the camera</li>
          <li>{total} images will be captured automatically</li>
        </ul>
      </div>
    </div>
  );
};

export default FaceCaptureComponent;
