import React, { useMemo } from 'react';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

export function LaptopModel({ status, ...props }) {
  
  const aluminium = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#d1d5db', 
    metalness: 0.8,
    roughness: 0.2
  }), []);

  const screenBlack = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#050505',
    metalness: 0.5,
    roughness: 0.2
  }), []);

  return (
    <group {...props}>
      {/* Base */}
      <RoundedBox args={[4, 0.2, 2.8]} radius={0.05} smoothness={4}>
         <primitive object={aluminium} attach="material" />
      </RoundedBox>

      {/* Screen Hinge */}
      <group position={[0, 0.1, -1.3]} rotation={[-0.2, 0, 0]}>
          {/* Lid Back */}
          <group position={[0, 1.4, 0]} rotation={[0.4, 0, 0]}> {/* Open angle */}
             <RoundedBox args={[4, 2.8, 0.1]} radius={0.05} smoothness={4}>
                 <primitive object={aluminium} attach="material" />
             </RoundedBox>
             
             {/* Screen Bezel & Display */}
             <group position={[0, 0, 0.06]}>
                 <mesh>
                     <planeGeometry args={[3.8, 2.6]} />
                     <primitive object={screenBlack} attach="material" />
                 </mesh>
                 
                 {/* Content Layer */}
                 <group position={[0, 0, 0.01]}>
                    <mesh>
                        <planeGeometry args={[3.8, 2.6]} />
                        <meshBasicMaterial color={status === 'success' ? '#064e3b' : '#1e3a8a'} />
                    </mesh>
                    
                    {/* UI Text */}
                    <group position={[0, 0, 0.01]}>
                        {status === 'success' ? (
                            <>
                                <Text 
                                    position={[0, 0.3, 0]} 
                                    fontSize={0.3} 
                                    color="#4ade80"
                                    anchorX="center" 
                                    anchorY="middle"
                                    font="https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxM.woff"
                                >
                                    ACCESS GRANTED
                                </Text>
                                <Text 
                                    position={[0, -0.2, 0]} 
                                    fontSize={0.2} 
                                    color="white"
                                    anchorX="center" 
                                    anchorY="middle"
                                    font="https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxM.woff"
                                >
                                    Attendance Recorded
                                </Text>
                            </>
                        ) : (
                             <>
                                <Text 
                                    position={[0, 0.3, 0]} 
                                    fontSize={0.3} 
                                    color="#60a5fa"
                                    anchorX="center" 
                                    anchorY="middle"
                                    font="https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxM.woff"
                                >
                                    SYSTEM ACTIVE
                                </Text>
                                <Text 
                                    position={[0, -0.2, 0]} 
                                    fontSize={0.15} 
                                    color="#94a3b8"
                                    anchorX="center" 
                                    anchorY="middle"
                                    font="https://fonts.gstatic.com/s/roboto/v18/KFOmCnqEu92Fr1Mu4mxM.woff"
                                >
                                    Monitoring...
                                </Text>
                            </>
                        )}
                    </group>
                 </group>
             </group>
          </group>
      </group>
    </group>
  );
}
