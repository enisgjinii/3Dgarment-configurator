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
import { GARMENT_MODELS } from '@/lib/garment-models';
import { getModelDiagnostics } from '@/lib/model-utils';
import { LogoDecal } from './logo-decal';
import type { Group } from 'three';
import { Podium } from './podium';

interface GarmentSceneProps {
  config: GarmentConfig;
  modelKey?: string;
  onCenterChange?: (center: THREE.Vector3) => void;
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
  showBody?: boolean;
  debugDumpMeshes?: boolean; // when true in development, print mesh names + parent chains
}

export function GarmentScene({
  config,
  modelKey = 'default',
  onCenterChange,
  onPanelTouch,
  autoRotate = false,
  showBody = true,
  debugDumpMeshes = false,
}: GarmentSceneProps) {
  const groupRef = useRef<Group>(null);
  const autoRotateGroupRef = useRef<Group>(null);
  const contentRef = useRef<Group>(null);
  const modelRef = useRef<THREE.Group | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [podiumRadius, setPodiumRadius] = useState(1.2);
  const [podiumHeight, setPodiumHeight] = useState(0.15);

  // Ensure every object under the rotating group inherits parent transforms when auto-rotate is enabled.
  useEffect(() => {
    if (!autoRotate) return;

    const targetGroup = autoRotateGroupRef.current ?? contentRef.current;
    if (!targetGroup) return;

    targetGroup.traverse((child) => {
      if (!child.matrixAutoUpdate) {
        child.matrixAutoUpdate = true;
        child.matrixWorldNeedsUpdate = true;
      }
    });
  }, [autoRotate]);

  // Helper: compute safe bounds (handles empty/invalid boxes)
  const getSafeBounds = useCallback((root: THREE.Object3D) => {
    const box = new THREE.Box3().setFromObject(root);
    const isEmpty = box.isEmpty();

    if (
      isEmpty ||
      !isFinite(box.min.x) ||
      !isFinite(box.min.y) ||
      !isFinite(box.min.z) ||
      !isFinite(box.max.x) ||
      !isFinite(box.max.y) ||
      !isFinite(box.max.z)
    ) {
      // Fallback: traverse meshes and union their geometry bounds even if invisible
      const union = new THREE.Box3();
      let found = false;
      root.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh && (mesh as any).isMesh && mesh.geometry) {
          const geom = mesh.geometry as THREE.BufferGeometry;
          if (!geom.boundingBox) geom.computeBoundingBox();
          if (geom.boundingBox) {
            const bb = geom.boundingBox.clone();
            bb.applyMatrix4(mesh.matrixWorld);
            if (!found) {
              union.copy(bb);
              found = true;
            } else {
              union.union(bb);
            }
          }
        }
      });

      if (found) {
        return {
          box: union,
          size: union.getSize(new THREE.Vector3()),
          center: union.getCenter(new THREE.Vector3()),
          valid: true,
        } as const;
      }

      // Final fallback: unit box around origin
      const fb = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
      return {
        box: fb,
        size: fb.getSize(new THREE.Vector3()),
        center: fb.getCenter(new THREE.Vector3()),
        valid: false,
      } as const;
    }

    return {
      box,
      size: box.getSize(new THREE.Vector3()),
      center: box.getCenter(new THREE.Vector3()),
      valid: true,
    } as const;
  }, []);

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

  // Ensure model and all children can inherit transforms from parent
  useEffect(() => {
    if (!model) return;

    model.matrixAutoUpdate = true;
    model.traverse((child) => {
      child.matrixAutoUpdate = true;
    });
  }, [model]);

  // No body visibility overrides; we render the model as authored keeping full hierarchy.

  // Center model horizontally only, keep vertical relationships intact
  useLayoutEffect(() => {
    if (!contentRef.current) return;

    contentRef.current.updateMatrixWorld(true);

    const { box, center, size } = getSafeBounds(contentRef.current);

    // Only center X and Z, keep Y position to maintain body-garment connection
    const safeMinY = isFinite(box.min.y) ? box.min.y : 0;
    contentRef.current.position.set(-center.x, -safeMinY, -center.z);

    // Store size for camera positioning
    if (groupRef.current) {
      groupRef.current.userData.modelSize = size;
      groupRef.current.userData.needsCameraUpdate = true;
    }

    // Update podium size to fit model footprint
    try {
      const footprint = Math.max(size.x, size.z);
      const radius = Math.max(0.6, footprint / 2 * 1.05);
      const height = Math.max(0.08, size.y * 0.04);
      setPodiumRadius(radius);
      setPodiumHeight(height);
    } catch (e) {
      // ignore
    }
  }, [model, getSafeBounds]);

  useEffect(() => {
    const root = modelRef.current;
    if (!root) return;

    // Optionally log diagnostics in development to help inspect hierarchy
    if (process.env.NODE_ENV === 'development') {
      const diagnostics = getModelDiagnostics(root);
      console.log(`Model ${modelKey} diagnostics:`, diagnostics);
    }

    setModelLoaded(true);
    // Optionally dump mesh names + parent chain for debugging in development
    if (process.env.NODE_ENV === 'development' && debugDumpMeshes) {
      console.group(`Mesh dump for model ${modelKey}`);
      root.traverse((child) => {
        if ((child as any).isMesh) {
          const chain: string[] = [];
          let n: any = child;
          while (n) {
            chain.push(n.name || n.id || '<unnamed>');
            n = n.parent as any;
          }
          console.log(chain.join(' <- '));
        }
      });
      console.groupEnd();
    }

    // Apply showBody visibility rules: use regex+ancestor-aware matching to hide nodes like "Joint (89)"
    try {
      const bodyNameRE = /\b(?:body|torso|skin|head|face|eye|eyelash|lash|brow|neck|chest|arm|hand|finger|leg|foot|toe|shoulder|hip|thigh|calf|ankle|wrist|elbow|knee|joint|joints)\b/i;
      const explicitNames = ['eye_l', 'eye_r', 'eyelash_l', 'eyelash_r'];
      const shouldShow = !!showBody;

      // Also allow per-model explicit hide list (substrings or exact names)
      const modelCfg = isFilename ? null : (GARMENT_MODELS[modelKey] as any);
      const perModelHide: string[] = (modelCfg && Array.isArray(modelCfg.hideMeshes) ? modelCfg.hideMeshes : []);

      const nodeMatchesBody = (obj: THREE.Object3D) => {
        let n: any = obj;
        while (n) {
          const nm = (n.name || '') + '';
          if (bodyNameRE.test(nm)) return true;
          // check per-model hide substrings
          if (perModelHide.some((h) => nm.toLowerCase().includes((h || '').toLowerCase()))) return true;
          n = n.parent as any;
        }
        return false;
      };

      root.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh && (mesh as any).isMesh) {
          const lname = (mesh.name || '').toLowerCase();
          const lnameNorm = lname.replace(/[^a-z0-9]+/g, '_');
          if (explicitNames.includes(lname) || explicitNames.includes(lnameNorm) || nodeMatchesBody(mesh)) {
            mesh.visible = shouldShow;
          }
        }
      });
    } catch (e) {
      // ignore
    }
  }, [model, modelKey]);

  useEffect(() => {
    setModelLoaded(false);
  }, [model]);

  // Reset any accumulated rotation whenever the user switches models so each starts from a neutral orientation.
  useEffect(() => {
    if (autoRotateGroupRef.current) {
      autoRotateGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [modelKey]);

  // No showBody reactivity needed.

  // Handle pointer/tap on meshes to identify panel touched
  const handlePointerDown = useCallback(
    (e: any) => {
      // Prevent orbit controls from immediately stealing the interaction
      e.stopPropagation();

      const picked = e.object as THREE.Object3D | undefined;
      if (!picked) return;

      const pickedName = (picked.name || '').trim();
      if (!pickedName) {
        onPanelTouch?.(null);
        return;
      }

      // Determine panel by explicit names in modelConfig.panels
      let panelKey: string | null = null;
      try {
        if (modelConfig && (modelConfig as any).panels) {
          const panels = (modelConfig as any).panels as Record<string, string[]>;
          for (const k of Object.keys(panels)) {
            const names = panels[k] || [];
            if (names.includes(pickedName)) {
              panelKey = k;
              break;
            }
          }
        }
      } catch (err) {
        // ignore
      }

      // Fallback heuristics
      if (!panelKey) {
        const lname = pickedName.toLowerCase();
        if (lname.includes('sleeve')) panelKey = 'sleeves';
        else if (lname.includes('neck') || lname.includes('collar')) panelKey = 'neckTrim';
        else if (
          lname.includes('body') ||
          lname.includes('skin') ||
          lname.includes('head') ||
          lname.includes('face') ||
          lname.includes('eye') ||
          lname.includes('lash') ||
          lname.includes('brow')
        ) {
          panelKey = 'body';
        }
      }

      onPanelTouch?.(panelKey);
    },
    [modelConfig, onPanelTouch],
  );

  // Update camera and subtle rotation animation
  useFrame((state, delta) => {
    if (groupRef.current && contentRef.current) {
      // Optional auto-rotate of everything inside the autoRotate group (garment, body, podium, decals)
      if (autoRotate && autoRotateGroupRef.current) {
        // Rotate at a visible speed (1 radian per second = ~57 degrees/sec)
        const speed = 1.0;
        autoRotateGroupRef.current.rotation.y += speed * delta;
      }
      // Update camera once when model is loaded or when geometry visibility changes
      if (groupRef.current.userData.needsCameraUpdate) {
        const camera = state.camera as THREE.PerspectiveCamera;

        // Calculate the vertical center of the model for camera lookAt
        contentRef.current.updateMatrixWorld(true);
        const { box, size, center } = getSafeBounds(contentRef.current);
        const maxDim = Math.max(size.x, size.y, size.z);
        const fov = camera.fov * (Math.PI / 180);
  // Move camera a bit further to ensure full model framing across variants
  const computedZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 2.2;
  // Ensure a sensible non-zero distance even for empty/very small bounds
  const cameraZ = Math.max(3.5, isFinite(computedZ) ? computedZ : 6);
        const safeY = isFinite(center.y)
          ? center.y
          : isFinite(box.min.y) && isFinite(box.max.y)
            ? (box.min.y + box.max.y) / 2
            : 0.5;
        const target = new THREE.Vector3(0, safeY, 0);

        camera.position.set(0, safeY, cameraZ);
        camera.lookAt(target);
        camera.updateProjectionMatrix();

        onCenterChange?.(target.clone());

        groupRef.current.userData.modelCenter = target;
        groupRef.current.userData.modelSize = size;

        groupRef.current.userData.needsCameraUpdate = false;
      }

      // Keep model static to avoid fighting with user camera interactions
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Rotate podium, garment, and decals together so the entire presentation turns in sync */}
      <group ref={autoRotateGroupRef}>
        <Podium radius={podiumRadius} height={podiumHeight} color="#f5f5f5" />
        <group ref={contentRef}>
          <primitive ref={modelRef} object={model} onPointerDown={handlePointerDown} />
        </group>
        {modelLoaded && config.logo && (
          <Suspense fallback={null}>
            <LogoDecal logo={config.logo} />
          </Suspense>
        )}
      </group>
    </group>
  );
}

export function preloadGarmentModels() {
  Object.values(GARMENT_MODELS).forEach((model) => {
    useGLTF.preload(model.url);
  });
}