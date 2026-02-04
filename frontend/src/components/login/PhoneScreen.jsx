import React from 'react';
import { Html } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';

export function PhoneScreen({ step }) {
  // step: 0=Off, 1=Wake/Camera, 2=Scanning, 3=Success
  
  return (
    <Html
      transform
      occlude
      position={[0, 0, 0.06]} // Slightly above the black screen backing
      style={{
        width: '370px',
        height: '775px',
        backgroundColor: '#000',
        borderRadius: '40px',
        overflow: 'hidden',
      }}
      scale={0.235} // Adjusted for 390px width to fit 2.3 unit model
    >
      <div className="w-full h-full relative flex flex-col font-sans text-white">
        
        {/* Status Bar */}
        <div className="absolute top-0 w-full p-6 flex justify-between items-center text-xs opacity-70 z-20">
            <span>12:00</span>
            <div className="flex gap-2">
                <span>5G</span>
                <span>100%</span>
            </div>
        </div>

        <AnimatePresence mode="wait">
            
            {/* State 0: Off / Black Screen */}
            {step < 1 && (
                <motion.div 
                    key="off"
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="absolute inset-0 bg-black z-30"
                />
            )}

            {/* State 1 & 2: Camera Viewfinder */}
            {step >= 1 && step < 3 && (
                <motion.div
                    key="camera"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-gray-900"
                >
                    {/* Simulated Camera Feed (Dark blurred bg) */}
                    <div className="absolute inset-0 bg-gradient-to-b from-gray-800 to-gray-900 opacity-80" />
                    
                    {/* Camera UI Overlays */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        {/* Focus Reticle */}
                        <motion.div 
                            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="w-48 h-48 border border-white/30 rounded-lg relative"
                        >
                            <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-cyan-400" />
                            <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-400" />
                            <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-400" />
                            <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-cyan-400" />
                        </motion.div>
                        
                        <p className="mt-8 text-sm font-mono text-cyan-400 opacity-80">
                            {step === 2 ? "SCANNING FACE..." : "ALIGN FACE"}
                        </p>
                    </div>

                    {/* Bottom Camera Controls */}
                    <div className="absolute bottom-16 w-full flex justify-center items-center gap-8">
                        <div className="w-12 h-12 rounded-full border border-white/20 bg-black/40" />
                        <div className="w-16 h-16 rounded-full border-4 border-white bg-white/10" />
                        <div className="w-12 h-12 rounded-full border border-white/20 bg-black/40" />
                    </div>
                </motion.div>
            )}

            {/* State 3: Success */}
            {step === 3 && (
                <motion.div
                    key="success"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute inset-0 bg-green-500 flex flex-col items-center justify-center p-8 text-center"
                >
                    <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6 shadow-lg">
                        <svg className="w-12 h-12 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h2 className="text-3xl font-bold mb-2">Authenticated</h2>
                    <p className="opacity-90">Welcome back, User</p>
                </motion.div>
            )}

        </AnimatePresence>
      </div>
    </Html>
  );
}
