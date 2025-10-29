'use client';

import { useEffect, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three'; // Import THREE properly to avoid module loading issues
import type { LogoConfig } from '@/lib/types/garment';

interface LogoDecalProps {
  logo: LogoConfig;
}

export function LogoDecal({ logo }: LogoDecalProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useTexture(logo.url);

  useEffect(() => {
    if (texture) {
      texture.colorSpace = THREE.SRGBColorSpace;
    }
  }, [texture]);

  return (
    <mesh
      ref={meshRef}
      position={[logo.position.x, logo.position.y, logo.position.z]}
      rotation={[0, 0, (logo.rotation * Math.PI) / 180]}
      scale={[logo.scale, logo.scale, logo.scale]}
    >
      <planeGeometry args={[1, 1]} />
      <meshStandardMaterial
        map={texture}
        transparent
        alphaTest={0.1}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </mesh>
  );
}
