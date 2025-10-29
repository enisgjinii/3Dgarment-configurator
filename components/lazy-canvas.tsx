'use client';

import { Suspense, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Preload } from '@react-three/drei';
import { GarmentScene } from './garment-scene';
import { Spinner } from './ui/spinner';
import type { GarmentConfig } from '@/lib/types/garment';
import * as THREE from 'three';

interface LazyCanvasProps {
  config: GarmentConfig;
  selectedModel: string;
  showBody?: boolean;
}

function CanvasContent({
  config,
  selectedModel,
  setRenderer,
  showBody,
}: {
  config: GarmentConfig;
  selectedModel: string;
  setRenderer: (renderer: THREE.WebGLRenderer) => void;
  showBody?: boolean;
}) {
  const [controlsKey, setControlsKey] = useState(0);

  useFrame(({ gl, scene }) => {
    setRenderer(gl);
    scene.background = new THREE.Color(0xffffff);
  });

  // Reset OrbitControls when model changes
  useEffect(() => {
    setControlsKey((prev) => prev + 1);
  }, [selectedModel]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow={false} />
      <directionalLight position={[-10, -10, -5]} intensity={0.3} castShadow={false} />

      <Environment preset="studio" />

      <GarmentScene config={config} modelKey={selectedModel} showBody={!!showBody} />

      <OrbitControls
        key={controlsKey}
        target={[0, 0, 0]}
        enablePan={false}
        enableZoom={true}
        minDistance={2}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2}
        enableDamping
        dampingFactor={0.05}
        makeDefault
      />

      <Preload all />
    </>
  );
}

export function LazyCanvas({ config, selectedModel, showBody = false }: LazyCanvasProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [_renderer, setRenderer] = useState<THREE.WebGLRenderer | undefined>(undefined);

  useEffect(() => {
    // Lazy load canvas when component mounts
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) {
    return (
      <div className="flex-1 relative flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="w-8 h-8" />
          <p className="text-sm text-muted-foreground">Initializing 3D viewer...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative bg-white">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
          stencil: false,
          depth: true,
        }}
        dpr={[1, 2]}
        frameloop="always"
        performance={{ min: 0.5 }}
        style={{ background: '#ffffff' }}
      >
        <Suspense fallback={null}>
          <CanvasContent
            config={config}
            selectedModel={selectedModel}
            setRenderer={setRenderer}
            showBody={showBody}
          />
        </Suspense>
      </Canvas>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <Suspense
          fallback={
            <div className="flex flex-col items-center gap-4 bg-background/80 backdrop-blur-sm p-8 rounded-lg">
              <Spinner className="w-8 h-8" />
              <p className="text-sm text-muted-foreground">Loading 3D model...</p>
            </div>
          }
        />
      </div>
    </div>
  );
}
