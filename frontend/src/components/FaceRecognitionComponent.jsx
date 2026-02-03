import React, { useRef, useState, useEffect } from 'react';
import axios from 'axios';
import './FaceRecognitionComponent.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const FaceRecognitionComponent = ({ sessionId, onFaceRecognized, autoMarkAttendance = false }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [isRunning, setIsRunning] = useState(false);
  const [recognizedFaces, setRecognizedFaces] = useState([]);
  const [attendanceList, setAttendanceList] = useState([]);
  const [message, setMessage] = useState('');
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
      setMessage('Camera ready. Click Start Recognition to begin.');
    } catch (err) {
      console.error('Error accessing camera:', err);
      setMessage('Error: Unable to access camera');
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

  const startRecognition = () => {
    setIsRunning(true);
    setMessage('Recognition active...');
    
    // Start recognition loop (every 500ms)
    intervalRef.current = setInterval(() => {
      recognizeFrame();
    }, 500);
  };

  const stopRecognition = () => {
    setIsRunning(false);
    setMessage('Recognition stopped');
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setRecognizedFaces([]);
  };

  const recognizeFrame = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    // Set canvas size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert to blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;

      try {
        const token = localStorage.getItem('token');
        const formData = new FormData();
        formData.append('image', blob, 'frame.jpg');

        const response = await axios.post(
          `${API_URL}/face/recognize/realtime`,
          formData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        if (response.data.success) {
          setRecognizedFaces(response.data.faces || []);
          
          // Auto mark attendance if enabled
          if (autoMarkAttendance && sessionId) {
            for (const face of response.data.faces) {
              if (face.user_id && face.confidence >= 50) {
                markAttendance(face);
              }
            }
          }
          
          // Notify parent component
          if (onFaceRecognized && response.data.faces.length > 0) {
            onFaceRecognized(response.data.faces);
          }
        }
      } catch (error) {
        console.error('Error recognizing frame:', error);
      }
    }, 'image/jpeg', 0.85);
  };

  const markAttendance = async (face) => {
    if (!sessionId || !face.user_id) return;

    // Check if already marked
    const alreadyMarked = attendanceList.some(item => item.user_id === face.user_id);
    if (alreadyMarked) return;

    try {
      const token = localStorage.getItem('token');
      
      // Capture current frame for attendance proof
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext('2d');
      context.drawImage(video, 0, 0);

      canvas.toBlob(async (blob) => {
        const formData = new FormData();
        formData.append('image', blob, 'attendance.jpg');
        formData.append('sessionId', sessionId);
        formData.append('studentId', face.user_id);

        const response = await axios.post(
          `${API_URL}/face/attendance/mark`,
          formData,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data'
            }
          }
        );

        if (response.data.success && !response.data.alreadyMarked) {
          setAttendanceList(prev => [...prev, {
            user_id: face.user_id,
            name: face.name,
            confidence: face.confidence,
            timestamp: new Date().toLocaleTimeString(),
            emotion: face.emotion
          }]);
          setMessage(`✓ Attendance marked for ${face.name}`);
        }
      }, 'image/jpeg', 0.95);
    } catch (error) {
      console.error('Error marking attendance:', error);
    }
  };

  // Draw overlay with bounding boxes
  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    const drawOverlay = () => {
      if (!video.videoWidth || !video.videoHeight) {
        requestAnimationFrame(drawOverlay);
        return;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      // Clear canvas
      context.clearRect(0, 0, canvas.width, canvas.height);

      // Draw bounding boxes for recognized faces
      recognizedFaces.forEach(face => {
        const { x, y, w, h } = face.bbox;
        const isRecognized = face.name !== 'Unknown';
        const color = isRecognized ? '#00ff00' : '#ff0000';

        // Draw rectangle
        context.strokeStyle = color;
        context.lineWidth = 3;
        context.strokeRect(x, y, w, h);

        // Draw label background
        const label = `${face.name} (${face.confidence.toFixed(1)}%)`;
        const emotionLabel = face.emotion || '';
        const fullLabel = `${label} | ${emotionLabel}`;
        
        context.font = '16px Arial';
        const metrics = context.measureText(fullLabel);
        const labelWidth = metrics.width + 10;
        const labelHeight = 25;

        context.fillStyle = color;
        context.fillRect(x, y - labelHeight, labelWidth, labelHeight);

        // Draw label text
        context.fillStyle = '#000000';
        context.fillText(fullLabel, x + 5, y - 7);

        // Draw confidence bar
        const barWidth = w;
        const barHeight = 5;
        context.fillStyle = 'rgba(0, 0, 0, 0.5)';
        context.fillRect(x, y + h + 5, barWidth, barHeight);
        context.fillStyle = color;
        context.fillRect(x, y + h + 5, (barWidth * face.confidence) / 100, barHeight);
      });

      // Draw info panel
      if (isRunning) {
        context.fillStyle = 'rgba(0, 0, 0, 0.7)';
        context.fillRect(10, 10, 200, 60);
        
        context.fillStyle = '#ffffff';
        context.font = '14px Arial';
        context.fillText(`Faces detected: ${recognizedFaces.length}`, 20, 30);
        context.fillText(`Recognized: ${recognizedFaces.filter(f => f.name !== 'Unknown').length}`, 20, 50);
      }

      requestAnimationFrame(drawOverlay);
    };

    drawOverlay();
  }, [recognizedFaces, isRunning]);

  return (
    <div className="face-recognition-container">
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
        {!isRunning ? (
          <button onClick={startRecognition} className="btn-primary">
            Start Recognition
          </button>
        ) : (
          <button onClick={stopRecognition} className="btn-danger">
            Stop Recognition
          </button>
        )}

        {message && (
          <div className="message">
            {message}
          </div>
        )}
      </div>

      {attendanceList.length > 0 && (
        <div className="attendance-list">
          <h3>Attendance Marked ({attendanceList.length})</h3>
          <div className="attendance-items">
            {attendanceList.map((item, index) => (
              <div key={index} className="attendance-item">
                <div className="student-info">
                  <span className="student-name">{item.name}</span>
                  <span className="student-time">{item.timestamp}</span>
                </div>
                <div className="student-meta">
                  <span className="confidence-badge">
                    {item.confidence.toFixed(1)}%
                  </span>
                  {item.emotion && (
                    <span className="emotion-badge">
                      {item.emotion}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {recognizedFaces.length > 0 && (
        <div className="current-faces">
          <h4>Currently Detected:</h4>
          <div className="face-chips">
            {recognizedFaces.map((face, index) => (
              <div
                key={face.face_id || index}
                className={`face-chip ${face.name !== 'Unknown' ? 'recognized' : 'unknown'}`}
              >
                <span className="face-name">{face.name}</span>
                <span className="face-confidence">{face.confidence.toFixed(0)}%</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FaceRecognitionComponent;
