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
import { fixModelRenderingIssues, getModelDiagnostics } from '@/lib/model-utils';
import { LogoDecal } from './logo-decal';
import type { Group } from 'three';
import { Podium } from './podium';

interface GarmentSceneProps {
  config: GarmentConfig;
  modelKey?: string;
  showBody?: boolean;
  onCenterChange?: (center: THREE.Vector3) => void;
  onPanelTouch?: (panelKey: string | null) => void;
  autoRotate?: boolean;
}

export function GarmentScene({
  config,
  modelKey = 'default',
  showBody = true,
  onCenterChange,
  onPanelTouch,
  autoRotate = false,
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

  // helper to set visibility of body parts
  const setBodyVisibility = useCallback(
    (root: THREE.Object3D | null, visible: boolean) => {
      if (!root) return;
      // If modelConfig has explicit panel names for body, use those
      const names: string[] = (modelConfig && modelConfig.panels && modelConfig.panels.body) || [];

      // Common alternate parts that should toggle with "Show Body"
      const bodyRelatedPatterns = [
        'body',
        'torso',
        'skin',
        'head',
        'face',
        'eye',
        'eyelash',
        'eyelashes',
        'brow',
        'eyebrow',
        'eye_l',
        'eye_r',
        'eyeleft',
        'eyeright',
        'neck',
        'chest',
        'arm',
        'hand',
        'finger',
        'leg',
        'foot',
        'toe',
        'shoulder',
        'hip',
        'thigh',
        'calf',
        'ankle',
        'wrist',
        'elbow',
        'knee',
        'spine',
        'pelvis',
        'ribcage',
        'skull',
        'jaw',
        'chin',
        'forehead',
        'cheek',
        'nose',
        'mouth',
        'lip',
        'ear',
        'hair',
        'scalp',
      ];

      root.traverse((child) => {
        if (!child.name) return;
        const lname = child.name.toLowerCase();
        // match by explicit names or fallback to containing common body-related tokens
        const matchesExplicit =
          names.length > 0 && names.some((n) => n === child.name || n.toLowerCase() === lname);
        const matchesFallback = bodyRelatedPatterns.some((p) => lname.includes(p));

        if (matchesExplicit || matchesFallback) {
          // animate opacity on meshes for a nicer transition
          // @ts-ignore
          if (child instanceof THREE.Mesh) {
            const mesh = child as THREE.Mesh;
            const rawMaterials = mesh.material;
            const materialArray = Array.isArray(rawMaterials) ? rawMaterials : [rawMaterials];

            const ensuredMaterials: THREE.MeshStandardMaterial[] = [];

            materialArray.forEach((mat, idx) => {
              let material = mat as THREE.MeshStandardMaterial;
              if (!material) return;

              // Clone material if not already cloned to avoid affecting other meshes
              if (!material.userData.isCloned) {
                const cloned = material.clone();
                cloned.userData = { ...material.userData, isCloned: true };
                if (Array.isArray(mesh.material)) {
                  (mesh.material as THREE.MeshStandardMaterial[])[idx] = cloned;
                } else {
                  mesh.material = cloned;
                }
                material = cloned;
              }

              material.transparent = true;

              if (!material.userData._savedVis) {
                material.userData._savedVis = {
                  colorWrite: typeof material.colorWrite === 'boolean' ? material.colorWrite : true,
                  depthWrite: typeof material.depthWrite === 'boolean' ? material.depthWrite : true,
                  opacity: typeof material.opacity === 'number' ? material.opacity : 1,
                  renderOrder: typeof mesh.renderOrder === 'number' ? mesh.renderOrder : 0,
                };
              }

              ensuredMaterials.push(material);
            });

            if (ensuredMaterials.length === 0) {
              return;
            }

            if (mesh.userData._savedBodyVisible === undefined) {
              mesh.userData._savedBodyVisible = mesh.visible;
            }

            const primaryMaterial = ensuredMaterials[0];
            const savedVisPrimary = primaryMaterial.userData._savedVis;
            const savedOpacity = savedVisPrimary?.opacity ?? 1;

            const savedMeshVisible = mesh.userData._savedBodyVisible as boolean;
            const savedRenderOrder = savedVisPrimary?.renderOrder ?? -10;

            // Set render order and depth testing to ensure proper layering
            mesh.renderOrder = visible ? savedRenderOrder : 1000;
            ensuredMaterials.forEach((material) => {
              material.depthTest = true;
            });

            const currentOpacity = typeof primaryMaterial.opacity === 'number'
              ? primaryMaterial.opacity
              : visible
                ? 0
                : savedOpacity;
            const targetOpacity = visible ? savedOpacity : 0;

            if (visible) {
              ensuredMaterials.forEach((material) => {
                const saved = material.userData._savedVis || {};
                material.colorWrite = saved.colorWrite ?? true;
                material.depthWrite = saved.depthWrite ?? true;
                material.userData._keepVisibleForDepth = false;
              });
              mesh.visible = savedMeshVisible ?? true;
            } else {
              ensuredMaterials.forEach((material) => {
                material.colorWrite = false;
                material.depthWrite = true;
                material.userData._keepVisibleForDepth = true;
              });
              mesh.visible = true;
            }

            ensuredMaterials.forEach((material) => {
              material.opacity = currentOpacity;
            });

            // Cancel any running animation on this mesh
            const running = (mesh.userData && mesh.userData._fadeAnim) as number | undefined;
            if (running) cancelAnimationFrame(running);

            const start = performance.now();
            const duration = 260; // ms
            const from = currentOpacity;
            const to = targetOpacity;

            const applyVisibility = (opacity: number) => {
              ensuredMaterials.forEach((material) => {
                material.opacity = opacity;
                material.needsUpdate = true;
              });
              const keepVisible = ensuredMaterials.some((mat) => mat.userData._keepVisibleForDepth === true);
              mesh.visible = keepVisible || opacity > 0.001;
            };

            if (Math.abs(from - to) < 0.01) {
              applyVisibility(to);
              return;
            }

            const tick = (now: number) => {
              const t = Math.min(1, (now - start) / duration);
              const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
              const nextOpacity = from + (to - from) * eased;
              applyVisibility(nextOpacity);

              if (t < 1) {
                // @ts-ignore
                mesh.userData._fadeAnim = requestAnimationFrame(tick);
              } else {
                // @ts-ignore
                mesh.userData._fadeAnim = undefined;
              }
            };

            // @ts-ignore
            mesh.userData._fadeAnim = requestAnimationFrame(tick);
          } else {
            // for non-mesh objects fallback to visible toggle
            // @ts-ignore
            child.visible = visible;
          }
        }
      });

      if (groupRef.current) {
        // Avoid forcing camera resets during visibility fades; let controls handle view.
      }
    },
    [modelConfig],
  );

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
    if (!root) {
      return;
    }

    // Fix common rendering issues first
    fixModelRenderingIssues(root, {
      fixTransparency: true,
      fixRenderOrder: true,
      fixNormals: true,
      debug: process.env.NODE_ENV === 'development',
    });

    // Apply materials to all parts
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

    // Debug: Log model diagnostics for troubleshooting
    if (process.env.NODE_ENV === 'development') {
      const diagnostics = getModelDiagnostics(root);
      console.log(`Model ${modelKey} diagnostics:`, diagnostics);

      if (diagnostics.materialIssues.length > 0) {
        console.warn(`Material issues found in ${modelKey}:`, diagnostics.materialIssues);
      }
    }

    // Control body visibility
    setBodyVisibility(root, !!showBody);

    setModelLoaded(true);
  }, [config, modelConfig, model, setBodyVisibility, showBody]);

  useEffect(() => {
    setModelLoaded(false);
  }, [model]);

  // Reset any accumulated rotation whenever the user switches models so each starts from a neutral orientation.
  useEffect(() => {
    if (autoRotateGroupRef.current) {
      autoRotateGroupRef.current.rotation.set(0, 0, 0);
    }
  }, [modelKey]);

  // react to showBody changes and toggle visibility live
  useEffect(() => {
    const root = modelRef.current;
    if (!root) return;
    setBodyVisibility(root, !!showBody);

    // Ensure all body parts have matrixAutoUpdate enabled so they inherit parent rotation
    root.traverse((child) => {
      if (child.name && (child.name.toLowerCase().includes('body') ||
        child.name.toLowerCase().includes('eye') ||
        child.name.toLowerCase().includes('lash'))) {
        (child as any).matrixAutoUpdate = true;
      }
    });
  }, [showBody, setBodyVisibility]);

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
        const computedZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.8;
        // Ensure a sensible non-zero distance even for empty/very small bounds
        const cameraZ = Math.max(2.5, isFinite(computedZ) ? computedZ : 5);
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