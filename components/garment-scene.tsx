'use client';

import {
  useRef,
  useEffect,
  useState,
  Suspense,
  useLayoutEffect,
  useMemo,
  useCallback,
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { GarmentConfig } from '@/lib/types/garment';
import { applyPanelMaterial } from '@/lib/garment-loader';
import { GARMENT_MODELS } from '@/lib/garment-models';
import { LogoDecal } from './logo-decal';
import type { Group } from 'three';

interface GarmentSceneProps {
  config: GarmentConfig;
  modelKey?: string;
}

export function GarmentScene({ config, modelKey = 'default' }: GarmentSceneProps) {
  const groupRef = useRef<Group>(null);
  const contentRef = useRef<Group>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const { camera } = useThree();

  // Check if modelKey is a predefined model or a filename
  const isFilename = modelKey.includes('.glb') || modelKey.includes('.gltf');
  const modelConfig = isFilename
    ? {
        url: `/models/${modelKey}`,
        panels: GARMENT_MODELS.default.panels, // Use default panels for new models
        materialIds: GARMENT_MODELS.default.materialIds,
      }
    : GARMENT_MODELS[modelKey] || GARMENT_MODELS.default;

  const { scene } = useGLTF(modelConfig.url);

  // Clone the scene to allow multiple instances and keep reference stable per modelKey
  const model = useMemo(() => scene.clone(true) as THREE.Group, [scene]);

  // Function to frame the model in the camera view
  const frameModel = useCallback(
    (target: Group | null) => {
      if (!target) return;

      // Ensure world matrices are up-to-date before computing bounds
      target.updateMatrixWorld(true);

      const initialBox = new THREE.Box3().setFromObject(target);
      const initialCenter = initialBox.getCenter(new THREE.Vector3());

      // Align model so the geometric center in X/Z is at origin and the bottom touches y = 0
      target.position.set(-initialCenter.x, -initialBox.min.y, -initialCenter.z);

      // Recompute matrices after moving the model
      target.updateMatrixWorld(true);

      const alignedBox = new THREE.Box3().setFromObject(target);
      const alignedCenter = alignedBox.getCenter(new THREE.Vector3());
      const alignedSize = alignedBox.getSize(new THREE.Vector3());

      // Calculate the distance needed to fit the model in view
      const maxDim = Math.max(alignedSize.x, alignedSize.y, alignedSize.z);
      const fov = (camera as THREE.PerspectiveCamera).fov * (Math.PI / 180);
      let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));

      // Optimal padding - not too close, not too far
      cameraZ *= 1.6;

      // Position camera to look at the centered model
      camera.position.set(0, alignedCenter.y, cameraZ);
      camera.lookAt(alignedCenter);

      // Update the camera's projection matrix
      camera.updateProjectionMatrix();
    },
    [camera],
  );

  useLayoutEffect(() => {
    frameModel(contentRef.current);
  }, [frameModel, model]);

  useEffect(() => {
    const root = modelRef.current;
    if (!root) {
      return;
    }

    applyPanelMaterial(root, modelConfig.panels.body, config.body.color, config.body.texture);
    applyPanelMaterial(
      root,
      modelConfig.panels.sleeves,
      config.sleeves.color,
      config.sleeves.texture,
    );
    applyPanelMaterial(
      root,
      modelConfig.panels.neckTrim,
      config.neckTrim.color,
      config.neckTrim.texture,
    );

    setModelLoaded(true);

    frameModel(contentRef.current);
  }, [config, modelConfig, model, frameModel]);

  useEffect(() => {
    setModelLoaded(false);
  }, [model]);

  // Subtle rotation animation
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <group ref={contentRef}>
        <primitive ref={modelRef} object={model} />
      </group>
      {modelLoaded && config.logo && (
        <Suspense fallback={null}>
          <LogoDecal logo={config.logo} />
        </Suspense>
      )}
    </group>
  );
}

export function preloadGarmentModels() {
  Object.values(GARMENT_MODELS).forEach((model) => {
    useGLTF.preload(model.url);
  });
}
