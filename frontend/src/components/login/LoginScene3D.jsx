import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, PerspectiveCamera, Float, Stars, Sparkles, Html } from '@react-three/drei';
import * as THREE from 'three';
import { PhoneModel } from './PhoneModel';
import { FaceGrid } from './FaceGrid';
import { AnimatePresence, motion } from 'framer-motion';

function SceneContent({ onSequenceComplete }) {
  const [step, setStep] = useState(0); // 0: Init, 1: Rise/Wake, 2: Scanning, 3: Success
  const [flash, setFlash] = useState(false);
  const phoneRef = useRef();
  
  // Animation Sequence Orchestrator
  useEffect(() => {
    let timeouts = [];

    const playScreenLoop = () => {
        // Reset to Step 1 (Phone stays UP, screen goes back to Camera info)
        setStep(1);
        setFlash(false);

        // Flash Effect
        timeouts.push(setTimeout(() => {
            setFlash(true);
            timeouts.push(setTimeout(() => setFlash(false), 100));
        }, 2000));

        // Step 2: Start Scanning
        timeouts.push(setTimeout(() => setStep(2), 2500));

        // Step 3: Success
        timeouts.push(setTimeout(() => {
            setStep(3);
            if(onSequenceComplete) onSequenceComplete();
        }, 5500));

        // Loop: Restart screen sequence (keep phone up)
        timeouts.push(setTimeout(playScreenLoop, 9000));
    };

    // Initial Rise (Happens only once on mount)
    timeouts.push(setTimeout(() => {
        setStep(1); // Phone rises up
        // Start the screen loop after the phone has risen
        timeouts.push(setTimeout(playScreenLoop, 1500));
    }, 500));

    return () => {
        timeouts.forEach(clearTimeout);
    };
  }, [onSequenceComplete]);

  // Frame loop for smooth interpolations
  useFrame((state, delta) => {
    if(!phoneRef.current) return;

    // Phone Movement Logic
    const targetY = step >= 1 ? -1 : -10; // -1 is visible center-ish, -10 is below screen
    const targetRotX = step >= 1 ? -0.2 : 0; // Slight tilt
    
    phoneRef.current.position.y = THREE.MathUtils.lerp(phoneRef.current.position.y, targetY, delta * 2);
    phoneRef.current.rotation.x = THREE.MathUtils.lerp(phoneRef.current.rotation.x, targetRotX, delta * 2);
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 10]} />
      <Environment preset="city" />
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#00f2ff" />
      
      {/* Background Ambience */}
      <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={30} scale={10} size={4} speed={0.4} opacity={0.5} color="#00f2ff" />

      {/* Floating Group for Phone */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
        <group ref={phoneRef} position={[0, -10, 0]} scale={1.0}>
            <PhoneModel step={step} flash={flash} />
            
            {/* Face Hologram appears ABOVE phone when scanning */}
            <group position={[0, 3.5, 0.5]} scale={step === 2 ? 1 : 0}>
                {step === 2 && (
                    <FaceGrid scanning={step === 2} />
                )}
            </group>
        </group>
      </Float>
    </>
  );
}

export function LoginScene3D({ onAnimationComplete }) {
  return (
    <div className="h-full w-full relative bg-gradient-to-b from-gray-900 via-purple-900/20 to-black">
      <Canvas dpr={1} gl={{ antialias: true, alpha: true }}>
        <Suspense fallback={null}>
            <SceneContent onSequenceComplete={onAnimationComplete} />
        </Suspense>
      </Canvas>
      {/* Decorative Gradient Overlay at bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent pointer-events-none" />
    </div>
  );
}

