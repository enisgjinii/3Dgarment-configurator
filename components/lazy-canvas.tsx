'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, Preload } from '@react-three/drei';
import { GarmentScene } from './garment-scene';
import { Spinner } from './ui/spinner';
import type { GarmentConfig } from '@/lib/types/garment';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface LazyCanvasProps {
  config: GarmentConfig;
  selectedModel: string;
  showBody?: boolean;
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
  onRendererReady?: (renderer: THREE.WebGLRenderer | undefined) => void;
}

function CanvasContent({
  config,
  selectedModel,
  setRenderer,
  showBody,
  onPanelTouch,
  autoRotate,
}: {
  config: GarmentConfig;
  selectedModel: string;
  setRenderer: (renderer: THREE.WebGLRenderer) => void;
  showBody?: boolean;
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
}) {
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0, 0]);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useFrame(({ gl, scene }) => {
    setRenderer(gl);
    scene.background = new THREE.Color(0xffffff);
  });

  // Reset controls only when switching models, not on orbit target updates
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.reset();
    controls.target.set(orbitTarget[0], orbitTarget[1], orbitTarget[2]);
    controls.update();
  }, [selectedModel]);

  const handleCenterChange = useCallback((center: THREE.Vector3) => {
    setOrbitTarget([center.x, center.y, center.z]);
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.copy(center);
    controls.update();
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.set(orbitTarget[0], orbitTarget[1], orbitTarget[2]);
    controls.update();
  }, [orbitTarget]);

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow={false} />
      <directionalLight position={[-10, -10, -5]} intensity={0.3} castShadow={false} />

      <Environment preset="studio" />

      <GarmentScene
        config={config}
        modelKey={selectedModel}
        showBody={!!showBody}
        onCenterChange={handleCenterChange}
        onPanelTouch={onPanelTouch}
        autoRotate={!!autoRotate}
      />

      <OrbitControls
        ref={controlsRef}
        enablePan={true}
        enableZoom={true}
        enableRotate={!autoRotate}
        // Relax distances to better fit a wide range of model sizes
        minDistance={0.5}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2}
        enableDamping={!autoRotate}
        dampingFactor={0.05}
        makeDefault
      />

      <Preload all />
    </>
  );
}

export function LazyCanvas({ config, selectedModel, showBody = false, onPanelTouch, autoRotate = false, onRendererReady }: LazyCanvasProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [_renderer, setRenderer] = useState<THREE.WebGLRenderer | undefined>(undefined);

  // wrapper so we store locally but also notify parent
  const handleSetRenderer = (r: THREE.WebGLRenderer | undefined) => {
    setRenderer(r);
    if (onRendererReady) onRendererReady(r);
  };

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
            setRenderer={handleSetRenderer}
            showBody={showBody}
            onPanelTouch={onPanelTouch}
            autoRotate={autoRotate}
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
