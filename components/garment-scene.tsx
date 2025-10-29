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
import { useFrame } from '@react-three/fiber';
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
  showBody?: boolean;
}

export function GarmentScene({ config, modelKey = 'default', showBody = true }: GarmentSceneProps) {
  const groupRef = useRef<Group>(null);
  const contentRef = useRef<Group>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);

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

  // helper to set visibility of body parts
  const setBodyVisibility = useCallback(
    (root: THREE.Object3D | null, visible: boolean) => {
      if (!root) return;
      // If modelConfig has explicit panel names for body, use those
      const names: string[] = (modelConfig && modelConfig.panels && modelConfig.panels.body) || [];

      root.traverse((child) => {
        if (!child.name) return;
        const lname = child.name.toLowerCase();
        // match by explicit names or fallback to containing 'body'
        const matchesExplicit = names.length > 0 && names.some((n) => n === child.name || n === child.name);
        const matchesFallback = lname.includes('body');
        if (matchesExplicit || matchesFallback) {
          // animate opacity on meshes for a nicer transition
          // @ts-ignore
          if (child instanceof THREE.Mesh) {
            const mesh = child as THREE.Mesh;
            // ensure material is cloned (applyPanelMaterial should have cloned it already)
            let material = mesh.material as THREE.MeshStandardMaterial;
            if (!material) return;

            // Clone material if not already cloned to avoid affecting other meshes
            if (!material.userData.isCloned) {
              material = material.clone();
              material.userData.isCloned = true;
              mesh.material = material;
            }

            // Ensure transparent so opacity works
            material.transparent = true;

            // Cancel any running animation on this mesh
            const running = (mesh.userData && mesh.userData._fadeAnim) as number | undefined;
            if (running) cancelAnimationFrame(running);

            // Start fade animation
            const start = performance.now();
            const duration = 260; // ms
            const from = typeof material.opacity === 'number' ? material.opacity : visible ? 0 : 1;
            const to = visible ? 1 : 0;

            // If already at target, just set visibility accordingly
            if (Math.abs(from - to) < 0.01) {
              material.opacity = to;
              mesh.visible = to > 0.001;
              material.needsUpdate = true;
              return;
            }

            const tick = (now: number) => {
              const t = Math.min(1, (now - start) / duration);
              // simple ease in-out cubic
              const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
              material.opacity = from + (to - from) * eased;
              material.needsUpdate = true;
              mesh.visible = material.opacity > 0.001;

              if (t < 1) {
                // @ts-ignore
                mesh.userData._fadeAnim = requestAnimationFrame(tick);
              } else {
                // finished
                mesh.visible = to > 0.001;
                material.opacity = to;
                material.needsUpdate = true;
                // clear handle
                // @ts-ignore
                mesh.userData._fadeAnim = undefined;
              }
            };

            // kick off
            // @ts-ignore
            mesh.userData._fadeAnim = requestAnimationFrame(tick);
          } else {
            // for non-mesh objects fallback to visible toggle
            // @ts-ignore
            child.visible = visible;
          }
        }
      });
    },
    [modelConfig],
  );

  // Center model horizontally only, keep vertical relationships intact
  useLayoutEffect(() => {
    if (!contentRef.current) return;

    contentRef.current.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(contentRef.current);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    // Only center X and Z, keep Y position to maintain body-garment connection
    contentRef.current.position.set(-center.x, -box.min.y, -center.z);

    // Store size for camera positioning
    if (groupRef.current) {
      groupRef.current.userData.modelSize = size;
      groupRef.current.userData.needsCameraUpdate = true;
    }
  }, [model]);

  useEffect(() => {
    const root = modelRef.current;
    if (!root) {
      return;
    }

    // Apply materials to all parts
    applyPanelMaterial(root, modelConfig.panels.body, config.body.color, config.body.texture);
    applyPanelMaterial(root, modelConfig.panels.sleeves, config.sleeves.color, config.sleeves.texture);
    applyPanelMaterial(root, modelConfig.panels.neckTrim, config.neckTrim.color, config.neckTrim.texture);

    // Control body visibility
    setBodyVisibility(root, !!showBody);

    setModelLoaded(true);
  }, [config, modelConfig, model, setBodyVisibility, showBody]);

  useEffect(() => {
    setModelLoaded(false);
  }, [model]);

  // react to showBody changes and toggle visibility live
  useEffect(() => {
    const root = modelRef.current;
    if (!root) return;
    setBodyVisibility(root, !!showBody);
  }, [showBody, setBodyVisibility]);

  // Update camera and subtle rotation animation
  useFrame((state) => {
    if (groupRef.current && contentRef.current) {
      // Update camera once when model is loaded
      if (groupRef.current.userData.needsCameraUpdate && groupRef.current.userData.modelSize) {
        const size = groupRef.current.userData.modelSize as THREE.Vector3;
        const camera = state.camera as THREE.PerspectiveCamera;

        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = camera.fov * (Math.PI / 180);
        const cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.8;

        // Calculate the vertical center of the model for camera lookAt
        contentRef.current.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(contentRef.current);
        const center = box.getCenter(new THREE.Vector3());

        camera.position.set(0, center.y, cameraZ);
        camera.lookAt(0, center.y, 0);
        camera.updateProjectionMatrix();

        groupRef.current.userData.needsCameraUpdate = false;
      }

      // Subtle rotation animation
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
