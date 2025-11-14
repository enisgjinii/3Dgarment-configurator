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
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
  showBody?: boolean;
  debugDumpMeshes?: boolean;
  onRendererReady?: (renderer: THREE.WebGLRenderer | undefined) => void;
}

function CanvasContent({
  config,
  selectedModel,
  setRenderer,
  onPanelTouch,
  autoRotate,
  showBody,
  debugDumpMeshes,
  setModelLoaded,
}: {
  config: GarmentConfig;
  selectedModel: string;
  setRenderer: (renderer: THREE.WebGLRenderer) => void;
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
  showBody?: boolean;
  debugDumpMeshes?: boolean;
  setModelLoaded?: (loaded: boolean) => void;
}) {
  const [orbitTarget, setOrbitTarget] = useState<[number, number, number]>([0, 0, 0]);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useFrame(({ gl, scene }) => {
    // Store renderer reference for parent use and one-time configuration
    setRenderer(gl);

    // Ensure physically-correct lighting and sRGB output for PBR fidelity
    try {
      const _gl: any = gl as any;
      _gl.physicallyCorrectLights = true;
      if ((THREE as any).SRGBColorSpace !== undefined) {
        _gl.outputColorSpace = (THREE as any).SRGBColorSpace;
      } else if ((THREE as any).sRGBEncoding !== undefined) {
        _gl.outputEncoding = (THREE as any).sRGBEncoding;
      }

      // Tone mapping for nicer highlights (optional)
      if (_gl.toneMapping !== undefined && (THREE as any).ACESFilmicToneMapping !== undefined) {
        _gl.toneMapping = (THREE as any).ACESFilmicToneMapping;
        _gl.toneMappingExposure = 1.0;
      }

      // Enable shadow map on renderer and prefer PCF soft shadows
      if (_gl.shadowMap) {
        _gl.shadowMap.enabled = true;
        _gl.shadowMap.type = (THREE as any).PCFSoftShadowMap ?? (THREE as any).PCFShadowMap;
      }
    } catch (e) {
      // ignore if renderer doesn't expose these in this environment
    }

    // White background for the canvas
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
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[10, 15, 8]}
        intensity={1.0}
        castShadow={true}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0005}
        shadow-normalBias={0.05}
      />
      <directionalLight position={[-8, -10, -6]} intensity={0.25} castShadow={false} />

      <Environment preset="studio" />

      <GarmentScene
        config={config}
        modelKey={selectedModel}
        onCenterChange={handleCenterChange}
        onPanelTouch={onPanelTouch}
        autoRotate={!!autoRotate}
        showBody={showBody}
        debugDumpMeshes={debugDumpMeshes}
        onModelLoaded={(loaded: boolean) => setModelLoaded?.(loaded)}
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

export function LazyCanvas({
  config,
  selectedModel,
  onPanelTouch,
  autoRotate = false,
  onRendererReady,
  showBody = true,
  debugDumpMeshes = false,
}: LazyCanvasProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [_renderer, setRenderer] = useState<THREE.WebGLRenderer | undefined>(undefined);
  const [isModelLoaded, setIsModelLoaded] = useState(false);

  // wrapper so we store locally but also notify parent
  const handleSetRenderer = (r: THREE.WebGLRenderer | undefined) => {
    setRenderer(r);
    if (onRendererReady) onRendererReady(r);
  };

  useEffect(() => {
    // Reset model loaded state when user switches models
    setIsModelLoaded(false);
  }, [selectedModel]);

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
            setModelLoaded={setIsModelLoaded}
            onPanelTouch={onPanelTouch}
            autoRotate={autoRotate}
            showBody={showBody}
            debugDumpMeshes={debugDumpMeshes}
          />
        </Suspense>
      </Canvas>

      <div
        className={`absolute inset-0 flex items-center justify-center z-50 ${
          !isModelLoaded
            ? 'bg-white/80 backdrop-blur-sm pointer-events-auto'
            : 'pointer-events-none'
        }`}
      >
        {!isModelLoaded ? (
          <div className="flex flex-col items-center gap-4 p-6 rounded">
            <Spinner className="w-12 h-12 text-black" />
            <p className="text-sm text-black">Loading 3D model...</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
