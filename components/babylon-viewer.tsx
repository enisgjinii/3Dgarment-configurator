'use client';

import { useEffect, useRef, useState, memo } from 'react';
import type { FC } from 'react';
import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  HemisphericLight,
  PointLight,
  Color4,
  SceneLoader,
  MeshBuilder,
  StandardMaterial,
  Color3,
  TransformNode,
  AbstractMesh,
  AssetsManager,
  AssetContainer,
  ImageProcessingConfiguration,
  Texture,
  PBRMaterial,
  DracoCompression,
  SceneOptimizer,
  SceneOptimizerOptions,
} from '@babylonjs/core';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import '@babylonjs/loaders/glTF';
import { GARMENT_MODELS } from '@/lib/garment-models';
import { flattenPatternImage } from '@/lib/image-utils';
import type { GarmentConfig } from '@/lib/types/garment';
import { Loader2, Camera, Video, Maximize, Minimize, Settings2, X } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RecordingSettingsDialog,
  type RecordingSettings,
} from '@/components/recording-settings-dialog';
import { RecordingBorder } from '@/components/recording-border';

// Simple in-memory texture cache to speed up texture swaps and avoid reloading the same image repeatedly.
const textureCache: Map<string, Texture> = new Map();

export interface BabylonViewerProps {
  selectedModel: string; // glb/gltf filename under public/models
  autoRotate?: boolean;
  showBody?: boolean;
  debugDumpMeshes?: boolean;
  config?: GarmentConfig;
  onAutoRotateChange?: (value: boolean) => void;
  onShowBodyChange?: (value: boolean) => void;
}

// Helper: ensure a mesh has UVs. If missing, generate simple UVs using a box/planar projection
const ensureMeshHasUVs = (m: AbstractMesh): boolean => {
  try {
    if (!m || !(m as any).getVerticesData) return false;
    const existing = (m as any).getVerticesData('uv');
    if (existing && existing.length > 0) return true;

    // Get positions (3 floats per vertex)
    const positions: number[] | Float32Array | undefined =
      (m as any).getVerticesData('position') || (m as any).getVerticesData('positions');
    if (!positions || positions.length === 0) return false;

    // Compute axis-aligned bounding box
    let minX = Number.POSITIVE_INFINITY,
      minY = Number.POSITIVE_INFINITY,
      minZ = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY,
      maxY = Number.NEGATIVE_INFINITY,
      maxZ = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    const sizeX = maxX - minX || 1;
    const sizeY = maxY - minY || 1;
    const sizeZ = maxZ - minZ || 1;

    // Create UVs per-vertex using X/Z projection (good heuristic for garments)
    const vertexCount = positions.length / 3;
    const uvs = new Float32Array(vertexCount * 2);
    for (let vi = 0; vi < vertexCount; ++vi) {
      const x = positions[vi * 3 + 0];
      const y = positions[vi * 3 + 1];
      const z = positions[vi * 3 + 2];

      // Use XZ projection: u from X axis, v from Z axis
      const u = (x - minX) / sizeX;
      const v = (z - minZ) / sizeZ;

      // Optional: flip V so textures aren't upside-down by default
      uvs[vi * 2 + 0] = u;
      uvs[vi * 2 + 1] = 1 - v;
    }

    // Apply UVs to mesh (updating vertex buffer)
    try {
      m.setVerticesData('uv', uvs, true);
      if (process.env.NODE_ENV === 'development') {
        console.log(
          'BabylonViewer: generated UVs for mesh',
          m.name || m.id,
          'vertexCount',
          vertexCount,
        );
      }
      return true;
    } catch (e) {
      if (process.env.NODE_ENV === 'development')
        console.warn('BabylonViewer: failed to set generated UVs', e);
      return false;
    }
  } catch (e) {
    return false;
  }
};

const BabylonViewer: FC<BabylonViewerProps> = ({
  selectedModel,
  autoRotate = false,
  showBody = true,
  debugDumpMeshes = false,
  config,
  onAutoRotateChange,
  onShowBodyChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const modelRootRef = useRef<TransformNode | null>(null);
  const shadowGenRef = useRef<ShadowGenerator | null>(null);
  // store original visibility per-mesh so we can restore when toggling showBody
  const savedVisibilityRef = useRef<Map<number, boolean>>(new Map());
  const autoRotateRef = useRef<boolean>(autoRotate);
  const showBodyRef = useRef<boolean | undefined>(undefined);
  const isMountedRef = useRef<boolean>(true);
  const isLoadingRef = useRef<boolean>(false);
  const modelCache = useRef<Map<string, AssetContainer>>(new Map());

  // Enable Draco Compression
  try {
    if (!DracoCompression.Configuration.decoder) {
      DracoCompression.Configuration.decoder = {
        wasmUrl: 'https://preview.babylonjs.com/draco_wasm_wrapper_gltf.js',
        wasmBinaryUrl: 'https://preview.babylonjs.com/draco_decoder.wasm',
        fallbackUrl: 'https://preview.babylonjs.com/draco_wasm_wrapper_gltf.js',
      };
    }
  } catch (e) {
    console.warn('BabylonViewer: Failed to configure Draco', e);
  }

  // Preload function
  const preloadModel = async (modelKey: string, scene: Scene) => {
    if (modelCache.current.has(modelKey)) return;

    const isFilename = modelKey.includes('.glb') || modelKey.includes('.gltf');
    let file = modelKey;
    let root = '/models/';

    if (!isFilename) {
      const mCfg = (GARMENT_MODELS as any)[modelKey];
      if (mCfg && mCfg.url) {
        const parts = mCfg.url.split('/');
        file = parts.pop() || '';
        root = parts.join('/') + '/';
      }
    }

    if (!file) return;

    try {
      console.log(`BabylonViewer: Preloading ${modelKey}...`);
      const container = await SceneLoader.LoadAssetContainerAsync(root, file, scene);
      if (container) {
        modelCache.current.set(modelKey, container);
        console.log(`BabylonViewer: Preloaded ${modelKey}`);
      }
    } catch (e) {
      console.warn(`BabylonViewer: Failed to preload ${modelKey}`, e);
    }
  };

  // Loading state
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [showRecordingDialog, setShowRecordingDialog] = useState(false);
  const [recordingSettings, setRecordingSettings] = useState<RecordingSettings | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordingStartTimeRef = useRef<number>(0);

  const cameraAnimationRef = useRef<any>(null);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showViewControls, setShowViewControls] = useState(false);

  type RealismTier = 'ultra' | 'high-mobile' | 'balanced-mobile';

  const getFullscreenElement = () => {
    const fullscreenDocument = document as Document & {
      webkitFullscreenElement?: Element | null;
      mozFullScreenElement?: Element | null;
      msFullscreenElement?: Element | null;
    };

    return (
      document.fullscreenElement ||
      fullscreenDocument.webkitFullscreenElement ||
      fullscreenDocument.mozFullScreenElement ||
      fullscreenDocument.msFullscreenElement ||
      null
    );
  };

  const downloadBlob = (blob: Blob, extension: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `garment-${Date.now()}.${extension}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  // Trigger preloading of other models after initial load
  useEffect(() => {
    if (!sceneRef.current) return;

    const timer = setTimeout(() => {
      const allKeys = Object.keys(GARMENT_MODELS);
      allKeys.forEach((key) => {
        if (key !== selectedModel) {
          preloadModel(key, sceneRef.current!);
        }
      });
    }, 2000); // Start preloading 2s after mount/change

    return () => clearTimeout(timer);
  }, [selectedModel]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!getFullscreenElement());

      requestAnimationFrame(() => {
        try {
          engineRef.current?.resize();
        } catch (error) {
          // ignore resize failures during fullscreen transitions
        }
      });
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange as EventListener);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange as EventListener);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange as EventListener,
      );
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange as EventListener);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange as EventListener);
    };
  }, []);

  const toggleFullscreen = async () => {
    const fullscreenTarget =
      (wrapperRef.current?.closest('[data-configurator-root="true"]') as HTMLElement | null) ||
      wrapperRef.current;

    const wrapper = fullscreenTarget as (HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    }) | null;
    const fullscreenDocument = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };

    if (!wrapper) {
      console.error('Canvas wrapper ref is not available');
      return;
    }

    try {
      if (!getFullscreenElement()) {
        // Request fullscreen with cross-browser support
        if (wrapper.requestFullscreen) {
          await wrapper.requestFullscreen();
        } else if ((wrapper as any).webkitRequestFullscreen) {
          // Safari support
          await (wrapper as any).webkitRequestFullscreen();
        } else if ((wrapper as any).mozRequestFullScreen) {
          // Firefox support
          await (wrapper as any).mozRequestFullScreen();
        } else if ((wrapper as any).msRequestFullscreen) {
          // IE/Edge support
          await (wrapper as any).msRequestFullscreen();
        }
      } else {
        // Exit fullscreen with cross-browser support
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (fullscreenDocument.webkitExitFullscreen) {
          await fullscreenDocument.webkitExitFullscreen();
        } else if (fullscreenDocument.mozCancelFullScreen) {
          await fullscreenDocument.mozCancelFullScreen();
        } else if (fullscreenDocument.msExitFullscreen) {
          await fullscreenDocument.msExitFullscreen();
        }
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err);
    }
  };

  // Start advanced recording with settings
  const startRecording = async (settings: RecordingSettings) => {
    const canvas = canvasRef.current;
    const scene = sceneRef.current;
    const camera = scene?.activeCamera as any;
    let stream: MediaStream | null = null;

    if (!canvas || !scene || !camera) return;

    try {
      // Setup camera animation
      if (settings.cameraAnimation !== 'none') {
        const { createCameraAnimation } = await import('@/lib/camera-animations');
        cameraAnimationRef.current = createCameraAnimation(
          camera,
          settings.cameraAnimation,
          settings.duration,
        );
        cameraAnimationRef.current.start();
      }

      // Setup recording
      stream = canvas.captureStream(settings.fps);
      const tracks = stream.getTracks();
      const qualityBitrates = {
        low: 2000000,
        medium: 5000000,
        high: 8000000,
        ultra: 15000000,
      };

      const preferredMimeTypes =
        settings.format === 'mp4'
          ? ['video/mp4;codecs=h264,aac', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4']
          : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];

      const selectedMimeType =
        preferredMimeTypes.find((mimeType) => MediaRecorder.isTypeSupported(mimeType)) || '';

      const options: MediaRecorderOptions = {
        videoBitsPerSecond: qualityBitrates[settings.quality],
      };

      if (selectedMimeType) {
        options.mimeType = selectedMimeType;
      }

      const nativeExtension = selectedMimeType.includes('mp4') ? 'mp4' : 'webm';
      const nativeMimeType = selectedMimeType || `video/${nativeExtension}`;
      const canRecordRequestedFormat =
        settings.format === 'webm' || (settings.format === 'mp4' && nativeExtension === 'mp4');

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];
      recordingStartTimeRef.current = Date.now();
      setRecordingSettings(settings);

      // Update progress
      const progressInterval = setInterval(() => {
        const elapsed = Date.now() - recordingStartTimeRef.current;
        const progress = Math.min(elapsed / (settings.duration * 1000), 1);
        setRecordingProgress(progress);

        if (progress >= 1) {
          clearInterval(progressInterval);
          if (mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
          }
        }
      }, 100);

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        try {
          clearInterval(progressInterval);
          tracks.forEach((track) => track.stop());

          if (cameraAnimationRef.current) {
            cameraAnimationRef.current.stop();
            cameraAnimationRef.current = null;
          }

          const recordedBlob = new Blob(recordedChunksRef.current, { type: nativeMimeType });

          let finalBlob = recordedBlob;
          let extension = nativeExtension;

          if (settings.format === 'gif') {
            const shouldAttemptGifConversion = !/Mobi|Android|iPhone|iPad|iPod/i.test(
              navigator.userAgent || '',
            );

            if (shouldAttemptGifConversion) {
              const convertingMsg = document.createElement('div');
              convertingMsg.className =
                'fixed top-4 left-1/2 -translate-x-1/2 bg-purple-500 text-white px-4 py-2 rounded-lg shadow-lg z-50';
              convertingMsg.textContent = 'Converting to GIF...';
              document.body.appendChild(convertingMsg);

              try {
                const { convertWebMToGIF } = await import('@/lib/video-converter');
                finalBlob = await convertWebMToGIF(recordedBlob);
                extension = 'gif';
              } finally {
                convertingMsg.remove();
              }
            }
          } else if (!canRecordRequestedFormat && settings.format === 'mp4') {
            console.warn(
              'BabylonViewer: Native MP4 recording is not supported in this browser. Saving WebM instead to avoid unstable client-side transcoding.',
            );
          }

          downloadBlob(finalBlob, extension);
        } catch (error) {
          console.error('Error processing video:', error);
          tracks.forEach((track) => track.stop());
          const fallbackBlob = new Blob(recordedChunksRef.current, { type: nativeMimeType });
          downloadBlob(fallbackBlob, nativeExtension);
        }

        setIsRecording(false);
        setRecordingProgress(0);
        setRecordingSettings(null);
        recordedChunksRef.current = [];
      };

      mediaRecorder.start();
      setIsRecording(true);

      // Auto-stop after duration
      setTimeout(() => {
        if (mediaRecorder.state !== 'inactive') {
          mediaRecorder.stop();
        }
      }, settings.duration * 1000);
    } catch (error) {
      console.error('Error starting recording:', error);
      try {
        stream?.getTracks?.().forEach((track) => track.stop());
      } catch (cleanupError) {
        // ignore cleanup failures
      }
      alert('Failed to start recording. Please check browser permissions.');
      if (cameraAnimationRef.current) {
        cameraAnimationRef.current.stop();
        cameraAnimationRef.current = null;
      }
    }
  };

  // Helper: apply a color/texture to named meshes under the modelRoot for Babylon scene
  const applyBabylonPanelMaterial = (
    panelNames: string[],
    color?: string | null,
    texture?: string | null,
    textureScale?: number,
  ) => {
    try {
      const scene = sceneRef.current;
      const root = modelRootRef.current;
      if (!scene || !root) return;

      const meshes = root.getChildMeshes();
      let applied = 0;
      meshes.forEach((m) => {
        try {
          if (!panelNames.includes(m.name)) return;

          let mat = m.material;

          // If neither color nor texture provided -> leave authored material
          if (!color && !texture) return;

          // Check if it's a PBR material (common in glTF) or Standard material
          const isPBR =
            mat && (mat as any).getClassName && (mat as any).getClassName() === 'PBRMaterial';

          if (process.env.NODE_ENV === 'development') {
            console.log(
              'BabylonViewer: mesh',
              m.name,
              'has material type:',
              mat ? (mat as any).getClassName?.() : 'none',
            );
          }

          // Clone existing material only when we will modify it
          if (!mat || !(mat as any).metadata || !(mat as any).metadata.isCloned) {
            const cloneName = (mat && mat.name ? mat.name : m.name + '_mat') + '_cloned';
            if (isPBR) {
              mat = mat ? (mat as PBRMaterial).clone(cloneName) : new PBRMaterial(cloneName, scene);
            } else {
              mat = mat
                ? (mat as StandardMaterial).clone(cloneName)
                : new StandardMaterial(cloneName, scene);
            }
            (mat as any).metadata = { isCloned: true };
            m.material = mat;
          }

          // Set color (will be used as tint if texture is also present, or white if only texture)
          const colorToApply = color ? Color3.FromHexString(color) : new Color3(1, 1, 1);

          if (isPBR) {
            // PBR Material (glTF standard)
            (mat as PBRMaterial).albedoColor = colorToApply;
            (mat as PBRMaterial).metallic = 0;
            (mat as PBRMaterial).roughness = 0.9;
          } else {
            // Standard Material
            (mat as StandardMaterial).diffuseColor = colorToApply;
            (mat as StandardMaterial).emissiveColor = new Color3(0, 0, 0);
            (mat as StandardMaterial).specularColor = new Color3(0.2, 0.2, 0.2);
          }

          if (process.env.NODE_ENV === 'development') {
            console.log(
              'BabylonViewer: Processing mesh',
              m.name,
              '- color:',
              color,
              'texture:',
              texture,
            );
          }

          // Handle texture
          if (texture && scene) {
            try {
              // Ensure the mesh has UVs. Colors work without UVs because we set material color directly,
              // but textures require UVs. If UVs are missing, generate a simple projection so textures map.
              try {
                ensureMeshHasUVs(m);
              } catch (e) {
                // ignore UV generation failures
              }
              // Use cached texture when available to speed up swaps and avoid reloading.
              const cacheKey = texture;
              const oldTex = isPBR
                ? (mat as PBRMaterial).albedoTexture
                : (mat as StandardMaterial).diffuseTexture;

              const applyTexToMaterial = (texToApply: Texture) => {
                try {
                  if (isPBR) {
                    (mat as PBRMaterial).albedoTexture = texToApply;
                    (mat as PBRMaterial).useAlphaFromAlbedoTexture = false;
                    (mat as PBRMaterial).metallic = 0;
                    (mat as PBRMaterial).roughness = 0.9;
                    (mat as PBRMaterial).unlit = false;
                    if (color) (mat as PBRMaterial).albedoColor = colorToApply;
                    else (mat as PBRMaterial).albedoColor = new Color3(1, 1, 1);
                  } else {
                    (mat as StandardMaterial).diffuseTexture = texToApply;
                    (mat as StandardMaterial).useAlphaFromDiffuseTexture = false;
                    if (color) (mat as StandardMaterial).diffuseColor = colorToApply;
                    else (mat as StandardMaterial).diffuseColor = new Color3(1, 1, 1);
                    (mat as StandardMaterial).emissiveColor = new Color3(0, 0, 0);
                    (mat as StandardMaterial).specularColor = new Color3(0.2, 0.2, 0.2);
                    (mat as StandardMaterial).ambientColor = new Color3(0.3, 0.3, 0.3);
                  }
                  try {
                    (mat as any).markAsDirty(1);
                  } catch (e) {
                    /* ignore */
                  }
                } catch (e) {
                  // ignore
                }
              };

              const cached = textureCache.get(cacheKey);
              if (cached) {
                // reuse existing cached texture instance
                try {
                  // Update tiling if needed
                  const isWoodTexture = texture.toLowerCase().includes('wood');
                  // Check for pattern in URL (Supabase storage) or data URI
                  const isPattern =
                    texture.startsWith('data:image/svg+xml') ||
                    texture.includes('/patterns/') ||
                    texture.includes('pattern');

                  const scaleVal = textureScale ?? (isWoodTexture ? 2 : isPattern ? 6 : 3);
                  cached.uScale = scaleVal;
                  cached.vScale = scaleVal;
                  cached.wrapU = Texture.WRAP_ADDRESSMODE;
                  cached.wrapV = Texture.WRAP_ADDRESSMODE;
                  cached.coordinatesIndex = 0;
                  cached.gammaSpace = true;
                  const maxAniso = scene.getEngine().getCaps().maxAnisotropy || 16;
                  cached.anisotropicFilteringLevel = maxAniso;
                } catch (e) {
                  // ignore
                }

                applyTexToMaterial(cached);
                applied++;
              } else {
                const loadTexture = (srcUrl: string) => {
                  const tex = new Texture(
                    srcUrl,
                    scene,
                    false, // noMipmap
                    true, // invertY
                    Texture.TRILINEAR_SAMPLINGMODE,
                    () => {
                      // onLoad: assign to material and render
                      try {
                        const isWoodTexture = texture.toLowerCase().includes('wood');
                        const isPattern =
                          texture.startsWith('data:image/svg+xml') ||
                          texture.includes('/patterns/') ||
                          texture.includes('pattern');

                        const scaleVal = textureScale ?? (isWoodTexture ? 2 : isPattern ? 6 : 3);
                        tex.uScale = scaleVal;
                        tex.vScale = scaleVal;
                        tex.wrapU = Texture.WRAP_ADDRESSMODE;
                        tex.wrapV = Texture.WRAP_ADDRESSMODE;
                        tex.coordinatesIndex = 0;
                        tex.gammaSpace = true;
                        const maxAniso = scene.getEngine().getCaps().maxAnisotropy || 16;
                        tex.anisotropicFilteringLevel = maxAniso;

                        // Cache the ready texture for next time
                        textureCache.set(cacheKey, tex);

                        // Apply texture to the material now that it is ready
                        applyTexToMaterial(tex);

                        // Dispose previous texture if it is not cached anywhere
                        try {
                          const oldUrl = (oldTex as any)?.url;
                          if (oldTex && (!oldUrl || !textureCache.has(oldUrl))) {
                            try {
                              oldTex.dispose();
                            } catch (e) {
                              /* ignore */
                            }
                          }
                        } catch (e) {
                          // ignore
                        }

                        // Force a render after texture loads
                        scene.render();
                      } catch (e) {
                        console.error('BabylonViewer: error in texture onLoad handler', e);
                      }
                    },
                    (message, exception) => {
                      // onError callback
                      console.error('BabylonViewer: texture load error:', message, exception);
                    },
                  );

                  // Ensure some default runtime config while texture loads
                  tex.hasAlpha = false;
                  applied++;
                };

                const isPatternToCheck =
                  texture.startsWith('data:image/svg+xml') ||
                  texture.includes('/patterns/') ||
                  texture.includes('pattern');

                if (isPatternToCheck && !texture.startsWith('data:')) {
                  flattenPatternImage(texture)
                    .then(loadTexture)
                    .catch(() => loadTexture(texture));
                } else {
                  loadTexture(texture);
                }
              }

              if (process.env.NODE_ENV === 'development') {
                console.log(
                  'BabylonViewer: applied texture',
                  texture,
                  'with color tint',
                  color,
                  'to',
                  isPBR ? 'PBR' : 'Standard',
                  'material on mesh',
                  m.name,
                );
              }
            } catch (e) {
              console.error('BabylonViewer: error loading texture:', e);
            }
          } else {
            // No texture - clear any existing texture
            if (isPBR) {
              if ((mat as PBRMaterial).albedoTexture) {
                try {
                  (mat as PBRMaterial).albedoTexture?.dispose();
                } catch (e) {
                  // ignore
                }
                (mat as PBRMaterial).albedoTexture = null;
              }
            } else {
              if ((mat as StandardMaterial).diffuseTexture) {
                try {
                  (mat as StandardMaterial).diffuseTexture?.dispose();
                } catch (e) {
                  // ignore
                }
                (mat as StandardMaterial).diffuseTexture = null as any;
              }
            }
          }

          applied++;
          if (process.env.NODE_ENV === 'development') {
            console.log(
              'BabylonViewer: applied material to mesh',
              m.name,
              '- color:',
              color,
              'texture:',
              texture,
            );
          }
        } catch (e) {
          // ignore per-mesh failures
        }
      });
      if (process.env.NODE_ENV === 'development' && applied > 0) {
        console.log('BabylonViewer: applied color to', applied, 'mesh(es)');
      }
    } catch (e) {
      // ignore
    }
  };

  useEffect(() => {
    // keep a ref in sync so the render loop can read the latest value
    // without needing to recreate the engine or rerun the whole effect.
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    showBodyRef.current = showBody;
    // if a model is already loaded, apply visibility immediately
    if (typeof showBody !== 'undefined' && modelRootRef.current) {
      const meshes = modelRootRef.current.getChildMeshes();

      // Helper: keep only meshes whose name contains 'cloth' (case-insensitive)
      const isCloth = (m: any) => {
        const lname = ((m.name || m.id) + '').toLowerCase();
        return lname.includes('cloth');
      };

      if (!showBody) {
        // Hide everything except cloth. Save original visibility so we can restore later.
        meshes.forEach((m) => {
          try {
            savedVisibilityRef.current.set(m.uniqueId, m.isVisible);
            m.isVisible = !!isCloth(m);
          } catch (e) {
            // ignore
          }
        });
      } else {
        // Restore saved visibility states where available, otherwise default to visible
        meshes.forEach((m) => {
          try {
            const key = m.uniqueId;
            if (savedVisibilityRef.current.has(key)) {
              m.isVisible = !!savedVisibilityRef.current.get(key);
            } else {
              m.isVisible = true;
            }
          } catch (e) {
            // ignore
          }
        });
        savedVisibilityRef.current.clear();
      }
    }
  }, [showBody]);

  // React to podium color changes and update material if scene already exists
  useEffect(() => {
    try {
      const scene = sceneRef.current;
      if (!scene) return;
      const pod = scene.getMeshByName('podium') as any;
      if (!pod || !pod.material) return;
      const mat = pod.material as StandardMaterial;
      if (config && config.podiumColor) {
        mat.diffuseColor = Color3.FromHexString(config.podiumColor);
      }
    } catch (e) {
      // ignore errors updating material
    }
  }, [config && config.podiumColor]);

  // When the config changes, apply garment panel color/texture overrides
  // to the Babylon model to mirror the three.js behavior.
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('BabylonViewer: config changed, applying colors and textures');
      console.log(
        'BabylonViewer: body color:',
        config?.body?.color,
        'body texture:',
        config?.body?.texture,
      );
    }
    try {
      if (!modelRootRef.current) {
        return;
      }
      const isFilename = selectedModel.includes('.glb') || selectedModel.includes('.gltf');
      let modelCfg = isFilename ? null : (GARMENT_MODELS as any)[selectedModel];

      // If receiving a filename, try to find a matching config in GARMENT_MODELS
      // This handles cases like 'underwear-base.glb' which is defined in GARMENT_MODELS.default
      if (isFilename && !modelCfg) {
        modelCfg = Object.values(GARMENT_MODELS).find(
          (m) => m.url && m.url.endsWith(selectedModel),
        );
      }

      // For filename-based models, skip panel-based application but still apply to cloth meshes
      if (modelCfg && modelCfg.panels) {
        // body
        if (modelCfg.panels.body && modelCfg.panels.body.length > 0) {
          applyBabylonPanelMaterial(
            modelCfg.panels.body,
            config && config.body ? (config.body.color ?? null) : null,
            config && config.body ? (config.body.texture ?? null) : null,
            config && config.body ? (config.body.textureScale ?? undefined) : undefined,
          );
        }
        // sleeves
        if (modelCfg.panels.sleeves && modelCfg.panels.sleeves.length > 0) {
          applyBabylonPanelMaterial(
            modelCfg.panels.sleeves,
            config && config.sleeves ? (config.sleeves.color ?? null) : null,
            config && config.sleeves ? (config.sleeves.texture ?? null) : null,
            config && config.sleeves ? (config.sleeves.textureScale ?? undefined) : undefined,
          );
        }
        // neckTrim
        if (modelCfg.panels.neckTrim && modelCfg.panels.neckTrim.length > 0) {
          applyBabylonPanelMaterial(
            modelCfg.panels.neckTrim,
            config && config.neckTrim ? (config.neckTrim.color ?? null) : null,
            config && config.neckTrim ? (config.neckTrim.texture ?? null) : null,
            config && config.neckTrim ? (config.neckTrim.textureScale ?? undefined) : undefined,
          );
        }
      }

      // Also apply garment color to any mesh whose name includes 'cloth' (case-insensitive)
      try {
        const meshes = modelRootRef.current.getChildMeshes();
        const clothNames = meshes
          .filter((m) => ((m.name || '') + '').toLowerCase().includes('cloth'))
          .map((m) => m.name);
        if (process.env.NODE_ENV === 'development') {
          console.log('BabylonViewer: found cloth meshes:', clothNames);
        }
        if (clothNames.length > 0) {
          if (process.env.NODE_ENV === 'development') {
            console.log('BabylonViewer: applying color', config?.body?.color, 'to cloth meshes');
          }
          applyBabylonPanelMaterial(
            clothNames,
            config && config.body ? (config.body.color ?? null) : null,
            config && config.body ? (config.body.texture ?? null) : null,
            config && config.body ? (config.body.textureScale ?? undefined) : undefined,
          );
        }
      } catch (e) {
        if (process.env.NODE_ENV === 'development') {
          console.error('BabylonViewer: error finding/applying cloth meshes:', e);
        }
      }
    } catch (e) {
      if (process.env.NODE_ENV === 'development') {
        console.error('BabylonViewer: error applying materials:', e);
      }
    }
  }, [selectedModel, config]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.error('BabylonViewer: Canvas ref is null');
      return;
    }

    // Reset loading state for new model
    isMountedRef.current = true;
    isLoadingRef.current = false;

    console.log(
      'BabylonViewer: Initializing engine with canvas:',
      canvas.width,
      'x',
      canvas.height,
    );
    const engine = new Engine(canvas, true, {
      preserveDrawingBuffer: true,
      stencil: false,
      disableWebGL2Support: false,
      alpha: true,
      premultipliedAlpha: false,
    });
    engineRef.current = engine;
    // Make the engine's internal canvas background transparent so the page
    // underneath can show through when the scene clear alpha is 0.
    engine.getRenderingCanvas()?.style.setProperty('background-color', 'transparent', 'important');

    const scene = new Scene(engine);
    sceneRef.current = scene;
    console.log('BabylonViewer: Scene created');

    // root URL where model files are served from and the requested file name
    const rootUrl = '/models/';
    const file = selectedModel;
    console.log('BabylonViewer: Loading model from:', rootUrl + file);
    // Fully transparent clear color so underlying content shows through the canvas
    scene.clearColor = new Color4(0, 0, 0, 0);
    // Keep the scene cleared every frame (with an alpha-clear) so the
    // underlying page shows through reliably. Using premultipliedAlpha:false
    // on the engine and a transparent clearColor produces true transparency.
    scene.autoClear = true;
    // Force the canvas CSS background to transparent (use !important to override global styles)
    if (canvas) {
      // Make the canvas CSS background transparent so the GL clear alpha is visible
      canvas.style.setProperty('background-color', 'transparent', 'important');
      // ensure canvas covers its container and has no gaps
      canvas.style.display = 'block';
    }

    // Make the wrapper container opaque white as well. This is intended to be a
    // permanent visual style for the viewer area. Keep wrapper transparent so
    // the canvas can show the page background when clear alpha is 0.
    if (wrapperRef.current) {
      wrapperRef.current.style.setProperty('background-color', 'transparent', 'important');
    }

    const camera = new ArcRotateCamera(
      'camera',
      Math.PI / 2,
      Math.PI / 2.3,
      4.5,
      new Vector3(0, 1.0, 0),
      scene,
    );
    camera.lowerRadiusLimit = 1.5;
    camera.upperRadiusLimit = 50;
    // Interaction tuning for immediate response with smooth motion.
    camera.wheelPrecision = 28;
    camera.inertia = 0.72;
    camera.panningInertia = 0.72;
    camera.angularSensibilityX = 1800;
    camera.angularSensibilityY = 1800;
    camera.useAutoRotationBehavior = false;
    camera.attachControl(canvas, true);

    // Performance-aware realism profile.
    // Goal: push visuals as high as possible on every device while preserving responsiveness.
    const getRealismTier = (): RealismTier => {
      try {
        const ua = navigator.userAgent || '';
        const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
        const deviceMemory = (navigator as any).deviceMemory || 4;
        const cores = navigator.hardwareConcurrency || 4;

        if (!isMobile && deviceMemory >= 8 && cores >= 8) return 'ultra';
        if (!isMobile && deviceMemory >= 4 && cores >= 4) return 'ultra';
        if (isMobile && deviceMemory >= 6 && cores >= 6) return 'high-mobile';
        return 'balanced-mobile';
      } catch (e) {
        return 'high-mobile';
      }
    };
    const realismTier = getRealismTier();

    const setDPR = () => {
      // Choose DPR based on performance tier to trade quality vs. speed.
      // Previous caps were noticeably soft on Retina/HiDPI screens.
      const rawDPR = window.devicePixelRatio || 1;
      const ua = navigator.userAgent || '';
      const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);
      let targetDpr = 1;

      if (realismTier === 'ultra') {
        targetDpr = Math.min(rawDPR, 2);
      } else if (realismTier === 'high-mobile') {
        targetDpr = Math.min(rawDPR, isMobile ? 1.5 : 1.75);
      } else {
        targetDpr = Math.min(rawDPR, isMobile ? 1.2 : 1.4);
      }

      engine.setHardwareScalingLevel(1 / targetDpr);
    };
    setDPR();

    // Tone mapping (ACES), mild exposure and contrast for nicer highlights
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType =
      ImageProcessingConfiguration.TONEMAPPING_STANDARD;
    scene.imageProcessingConfiguration.exposure = 1.0;
    scene.imageProcessingConfiguration.contrast = 1.0;
    // Apply image processing by post-process when available for consistent color output
    try {
      scene.imageProcessingConfiguration.applyByPostProcess = true;
    } catch (e) {
      // ignore if running on older Babylon versions
    }

    // Post-processing and MSAA tuned per performance tier
    let pipeline: DefaultRenderingPipeline | null = null;
    {
      pipeline = new DefaultRenderingPipeline('defaultPipeline', true, scene, [camera]);
      pipeline.fxaaEnabled = true;
      try {
        const caps: any = engine.getCaps ? engine.getCaps() : {};
        const maxMSAA = (caps && (caps.maxMSAASamples || caps.maxSamples || 8)) || 8;
        if (realismTier === 'ultra') {
          pipeline.samples = Math.min(4, maxMSAA); // 4x MSAA is sufficient
        } else {
          pipeline.samples = Math.min(2, maxMSAA); // Keep some MSAA for medium devices
        }
      } catch (e) {
        pipeline.samples = 1;
      }

      // Cinematic post-processing for a more realistic look.
      pipeline.bloomEnabled = true;
      pipeline.bloomThreshold = realismTier === 'balanced-mobile' ? 0.9 : 0.82;
      pipeline.bloomWeight = realismTier === 'ultra' ? 0.28 : 0.2;
      pipeline.bloomKernel = realismTier === 'ultra' ? 96 : realismTier === 'high-mobile' ? 72 : 48;
      pipeline.bloomScale = 0.5;

      pipeline.sharpenEnabled = true;
      pipeline.sharpen.colorAmount = realismTier === 'ultra' ? 1.0 : 0.85;
      pipeline.sharpen.edgeAmount = realismTier === 'ultra' ? 0.35 : 0.22;

      // Keep output clean and neutral by default (no film grain / color fringing).
      pipeline.grainEnabled = false;
      pipeline.chromaticAberrationEnabled = false;
    }

    // Layered studio lighting for more depth and realism.
    const hemi = new HemisphericLight('hemi1', new Vector3(0, 1, 0), scene);
    hemi.intensity = realismTier === 'ultra' ? 0.5 : 0.45;

    const fillLight = new PointLight('fillLight', new Vector3(-4, 4, -3), scene);
    fillLight.intensity = realismTier === 'ultra' ? 0.35 : 0.25;
    fillLight.range = 18;

    const rimLight = new PointLight('rimLight', new Vector3(4.5, 5, 4), scene);
    rimLight.intensity = realismTier === 'ultra' ? 0.45 : 0.3;
    rimLight.range = 22;

    // Key directional light for defined shadows
    const dirLight = new DirectionalLight('dir', new Vector3(-0.5, -1.0, -0.4), scene);
    dirLight.position = new Vector3(5, 8, 5);
    dirLight.intensity = realismTier === 'ultra' ? 1.25 : 1.1;

    // High quality soft shadows
    {
      const maxTex = engine.getCaps()?.maxTextureSize || 4096;
      let shadowMapSize = Math.min(realismTier === 'ultra' ? 4096 : 2048, maxTex);
      if (realismTier === 'balanced-mobile') shadowMapSize = Math.min(1536, maxTex);

      const shadowGen = new ShadowGenerator(shadowMapSize, dirLight);
      shadowGen.useBlurExponentialShadowMap = true;
      shadowGen.blurKernel = realismTier === 'ultra' ? 56 : 36;
      // Bias tuning to reduce acne/shimmer without making shadows float.
      shadowGen.bias = realismTier === 'ultra' ? 0.00012 : 0.00018;
      shadowGen.normalBias = realismTier === 'ultra' ? 0.035 : 0.05;
      shadowGen.darkness = realismTier === 'ultra' ? 0.3 : 0.24;
      shadowGen.transparencyShadow = true;

      try {
        shadowGen.usePercentageCloserFiltering = true;
      } catch (e) {
        // ignore if not available
      }
      // Use kernel blur if available for smoother results
      try {
        // newer Babylon versions offer useKernelBlur/kernel
        (shadowGen as any).useKernelBlur = true;
        (shadowGen as any).kernel = realismTier === 'ultra' ? 64 : 40;
      } catch (e) {
        // ignore if not present
      }

      // Contact hardening can cause noisy shadow edges on some GPUs/drivers.
      // Keep it disabled for consistent, clean output.
      try {
        (shadowGen as any).useContactHardeningShadow = false;
      } catch (e) {
        // ignore if not available
      }

      shadowGenRef.current = shadowGen;
    }

    // Initialize SceneOptimizer for automatic performance tuning
    // Initialize SceneOptimizer for automatic performance tuning
    // Use aggressive config for low tier, moderate for others
    if (realismTier === 'balanced-mobile') {
      const optimizerOptions = SceneOptimizerOptions.HighDegradationAllowed(30);

      // Keep only non-destructive optimizations for low-end devices.
      optimizerOptions.optimizations = optimizerOptions.optimizations.filter(
        (o) =>
          o.constructor.name !== 'MergeMeshesOptimization' &&
          o.constructor.name !== 'RemoveMeshOptimization' &&
          o.constructor.name !== 'TextureOptimization' &&
          o.constructor.name !== 'HardwareScalingOptimization',
      );
      SceneOptimizer.OptimizeAsync(scene, optimizerOptions);
    }

    // Simple podium (optional)
    const podium = MeshBuilder.CreateCylinder(
      'podium',
      { diameter: 2.0, height: 0.12, tessellation: 64 },
      scene,
    );
    // Place podium so its top sits at y=0, keeping it under the model without overlap
    podium.position = new Vector3(0, -0.06, 0);
    const podiumMat = new StandardMaterial('podiumMat', scene);
    try {
      const hex = config && config.podiumColor ? config.podiumColor : '#f5f5f5';
      podiumMat.diffuseColor = Color3.FromHexString(hex);
    } catch (e) {
      podiumMat.diffuseColor = new Color3(0.96, 0.96, 0.96);
    }
    podiumMat.specularColor = new Color3(0, 0, 0);
    podium.material = podiumMat;
    podium.isPickable = false;
    podium.receiveShadows = true;

    // Container to optionally rotate model
    const modelRoot = new TransformNode('modelRoot', scene);
    modelRootRef.current = modelRoot;

    const resize = () => {
      setDPR();
      engine.resize();
    };
    window.addEventListener('resize', resize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' && wrapperRef.current
        ? new ResizeObserver(() => resize())
        : null;
    resizeObserver?.observe(wrapperRef.current);

    // Real-time render loop with no artificial frame delay.
    const renderStep = () => {
      // skip rendering when the document is hidden
      if (document.hidden) return;

      const deltaTime = engine.getDeltaTime();

      if (autoRotateRef.current && modelRootRef.current) {
        modelRootRef.current.addRotation(0, deltaTime * 0.001, 0);
      }

      // Update camera animation during recording
      if (cameraAnimationRef.current) {
        cameraAnimationRef.current.update(deltaTime);
      }

      scene.render();
    };

    engine.runRenderLoop(renderStep);
    console.log('BabylonViewer: Render loop started');

    const onVisibility = () => {
      try {
        if (document.hidden) {
          engine.stopRenderLoop(renderStep);
        } else {
          engine.runRenderLoop(renderStep);
        }
      } catch (e) {
        // ignore
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Debug: log computed backgrounds and bounds so we can trace any layer
    // that might still be showing a gray color behind the canvas.
    try {
      const elems = [
        { name: 'documentElement', el: document.documentElement },
        { name: 'body', el: document.body },
        { name: 'configuratorRoot', el: canvas.closest('.flex') as HTMLElement | null },
        { name: 'wrapper', el: wrapperRef.current },
        { name: 'canvas', el: canvas },
      ];

      elems.forEach(({ name, el }) => {
        if (!el) return;
        const cs = window.getComputedStyle(el);

        console.debug('BG-DEBUG', name, {
          background: cs.backgroundColor,
          opacity: cs.opacity,
          zIndex: cs.zIndex,
          rect: el.getBoundingClientRect(),
        });
      });
    } catch (e) {
      // ignore
    }

    const load = async () => {
      try {
        if (!selectedModel) {
          setIsLoading(false);
          setLoadingProgress(0);
          return;
        }

        // Check if component is still mounted before loading
        if (!isMountedRef.current) return;

        // Prevent concurrent loads
        if (isLoadingRef.current) {
          console.log('BabylonViewer: Already loading, skipping duplicate load request');
          return;
        }

        isLoadingRef.current = true;

        console.log('BabylonViewer: Starting to load model:', selectedModel);
        console.log('BabylonViewer: Full path:', rootUrl + file);
        console.log('BabylonViewer: Scene exists:', !!scene, 'Scene disposed:', scene?.isDisposed);
        console.log('BabylonViewer: isMounted:', isMountedRef.current);
        setIsLoading(true);
        setLoadingProgress(10);

        // Load the model with progress tracking
        console.log('BabylonViewer: About to call SceneLoader.LoadAssetContainerAsync...');
        const container = await SceneLoader.LoadAssetContainerAsync(rootUrl, file, scene, (evt) => {
          console.log('BabylonViewer: Progress event:', evt.loaded, '/', evt.total);
          if (evt.lengthComputable && evt.total > 0) {
            const progress = (evt.loaded / evt.total) * 100;
            console.log('BabylonViewer: Progress:', progress + '%');
            setLoadingProgress(Math.round(Math.max(10, progress)));
          } else {
            // If not computable, show indeterminate progress
            console.log('BabylonViewer: Progress not computable, showing 50%');
            setLoadingProgress(50);
          }
        });

        console.log('BabylonViewer: Container loaded, has', container.meshes.length, 'meshes');

        // Check again after async operation
        if (!isMountedRef.current || !scene || scene.isDisposed) {
          container.dispose();
          return;
        }

        container.addAllToScene();
        setLoadingProgress(100);
        console.log('BabylonViewer: Model container added to scene');

        if (!modelRootRef.current || !isMountedRef.current) return;
        // Parent all root nodes to modelRoot
        container.rootNodes.forEach((node: any) => {
          // Avoid reparenting camera/lights created by us
          if ((node as any).id !== 'camera' && node.name !== 'hemi1') {
            (node as any).parent = modelRootRef.current!;
          }
        });

        // Improve texture quality globally: anisotropy, sampling and color-space for color maps
        scene.textures.forEach((t) => {
          try {
            const maxAniso = scene.getEngine().getCaps().maxAnisotropy || 8;
            // Use the maximum supported anisotropy for crisp texture detail at grazing angles
            t.anisotropicFilteringLevel = maxAniso;

            // Prefer trilinear sampling where available for smoother mip transitions
            try {
              // updateSamplingMode expects a single argument in some Babylon versions
              if (typeof (t as any).updateSamplingMode === 'function') {
                (t as any).updateSamplingMode(Texture.TRILINEAR_SAMPLINGMODE);
              }
            } catch (e) {
              // ignore if method unavailable
            }

            // Guess color vs non-color textures from their name and set gamma/linear appropriately
            const lname = (t.name || '').toLowerCase();
            const isNonColor =
              /normal|roughness|metal|metalness|ao|emissive|height|displacement|bump/.test(lname);
            try {
              if ((t as any).gammaSpace !== undefined) {
                // Babylon v5+ has gammaSpace flag
                (t as any).gammaSpace = !isNonColor;
              }
            } catch (e) {
              // ignore
            }
          } catch (e) {
            // ignore individual texture failures
          }
        });

        // Tune loaded PBR materials for more realistic response without overriding authored textures.
        scene.materials.forEach((material) => {
          try {
            if (!material || material.getClassName?.() !== 'PBRMaterial') return;
            const pbr = material as PBRMaterial;

            pbr.usePhysicalLightFalloff = true;
            pbr.environmentIntensity = realismTier === 'ultra' ? 1.2 : 1.05;
            pbr.cameraExposure = realismTier === 'ultra' ? 1.03 : 1.0;
            pbr.cameraContrast = realismTier === 'ultra' ? 1.06 : 1.03;

            if (pbr.metallic === undefined || Number.isNaN(pbr.metallic)) {
              pbr.metallic = 0;
            }
            if (pbr.roughness === undefined || Number.isNaN(pbr.roughness)) {
              pbr.roughness = 0.85;
            }

            // Slight sheen-like feel on garments while staying subtle.
            if ((pbr as any).clearCoat) {
              (pbr as any).clearCoat.isEnabled = true;
              (pbr as any).clearCoat.intensity = realismTier === 'ultra' ? 0.14 : 0.08;
              (pbr as any).clearCoat.roughness = 0.78;
            }
          } catch (e) {
            // ignore per-material failures
          }
        });

        // Ensure the scene has a simple environment for PBR/Irradiance if none provided
        try {
          // createDefaultEnvironment will create an environmentTexture suitable for PBR on supported Babylon versions
          if (typeof (scene as any).createDefaultEnvironment === 'function') {
            // Disable the generated skybox so it doesn't draw an opaque background
            // behind the model. We still allow generation of an environmentTexture
            // for PBR lighting when available.
            const envHelper = (scene as any).createDefaultEnvironment({
              createGround: false,
              createSkybox: false,
            });
            if (envHelper) {
              // Some Babylon versions attach the environmentTexture directly to the scene
              if ((envHelper as any).environmentTexture) {
                scene.environmentTexture = (envHelper as any).environmentTexture;
              }
              // Ensure there is at least a basic scene.environmentTexture
              if (
                !scene.environmentTexture &&
                (envHelper as any).generatedScene &&
                (envHelper as any).generatedScene.environmentTexture
              ) {
                scene.environmentTexture = (envHelper as any).generatedScene.environmentTexture;
              }
              scene.environmentIntensity = 1.0;
            }
            // If an environment texture exists, ensure it's sampled at high anisotropy too
            try {
              const maxAnisoEnv = scene.getEngine().getCaps().maxAnisotropy || 8;
              if (
                scene.environmentTexture &&
                (scene.environmentTexture as any).anisotropicFilteringLevel !== undefined
              ) {
                (scene.environmentTexture as any).anisotropicFilteringLevel = maxAnisoEnv;
              }
            } catch (e) {
              // ignore
            }
          }
        } catch (e) {
          // ignore if not supported
        }

        // Enable soft shadows on meshes, if any
        const sg = shadowGenRef.current;
        if (sg) {
          const meshes = modelRootRef.current.getChildMeshes() as AbstractMesh[];
          meshes.forEach((m) => {
            m.receiveShadows = true;
            sg.addShadowCaster(m);
          });
        }

        // Frame the model: compute bounding box and align Y to ground
        const meshes = modelRootRef.current.getChildMeshes();
        // Determine per-model hide substrings when selectedModel is a known key
        const isFilename = selectedModel.includes('.glb') || selectedModel.includes('.gltf');
        const modelCfg = isFilename ? null : (GARMENT_MODELS as any)[selectedModel];
        const perModelHide: string[] =
          modelCfg && Array.isArray(modelCfg.hideMeshes) ? modelCfg.hideMeshes : [];

        // Ensure visibility matches the current showBody toggle right after load.
        // New behavior: when showBody is false, hide everything except meshes whose
        // name contains 'cloth' (case-insensitive). When re-enabling, restore saved visibility.
        try {
          const show = typeof showBodyRef.current === 'undefined' ? true : !!showBodyRef.current;
          const isCloth = (m: any) => {
            const lname = ((m.name || m.id) + '').toLowerCase();
            return lname.includes('cloth');
          };

          if (!show) {
            meshes.forEach((m) => {
              try {
                savedVisibilityRef.current.set(m.uniqueId, m.isVisible);
                m.isVisible = !!isCloth(m);
              } catch (e) {
                // ignore
              }
            });
          } else {
            meshes.forEach((m) => {
              try {
                const key = m.uniqueId;
                if (savedVisibilityRef.current.has(key)) {
                  m.isVisible = !!savedVisibilityRef.current.get(key);
                } else {
                  // Default to visible if no saved state
                  m.isVisible = true;
                }
                // Double check: if it's the body mesh and we want to show it, force it
                if (savedVisibilityRef.current.size === 0 && !isCloth(m)) {
                  m.isVisible = true;
                }
              } catch (e) {
                // ignore
              }
            });
            savedVisibilityRef.current.clear();
          }

          // Development-only dump of mesh names and parent chains to help identify
          // edge-case naming where exporters include odd tokens like "Joint (89)".
          try {
            if (debugDumpMeshes && process.env.NODE_ENV === 'development') {
              console.debug('BABYLON-MESH-DUMP for', selectedModel);
              meshes.forEach((m) => {
                const chain: string[] = [];
                let n: any = m;
                while (n) {
                  chain.unshift((n.name || n.id || '').toString());
                  n = n.parent;
                }

                console.debug('mesh:', m.name || m.id || '<unnamed>', 'chain:', chain.join(' > '));
              });
            }
          } catch (e) {
            // ignore logging failures
          }
        } catch (e) {
          // ignore
        }
        if (meshes.length > 0) {
          const bounds = meshes[0].getBoundingInfo().boundingBox;
          let min = bounds.minimumWorld.clone();
          let max = bounds.maximumWorld.clone();
          for (let i = 1; i < meshes.length; i++) {
            const b = meshes[i].getBoundingInfo().boundingBox;
            min = Vector3.Minimize(min, b.minimumWorld);
            max = Vector3.Maximize(max, b.maximumWorld);
          }
          const size = max.subtract(min);
          const center = min.add(size.scale(0.5));

          // Center the model at origin, with bottom at y=0
          modelRootRef.current.position = new Vector3(-center.x, -min.y, -center.z);

          const camera = scene.activeCamera as ArcRotateCamera;
          const maxDim = Math.max(size.x, size.y, size.z);

          // Adjust camera to frame the model better
          camera.radius = Math.max(3.5, maxDim * 2.2);
          // Target the center of the model vertically
          camera.target = new Vector3(0, size.y * 0.45, 0);
          // Adjust camera angle for better view
          camera.alpha = Math.PI / 2;
          camera.beta = Math.PI / 2.3;
        }

        // Model loaded successfully
        console.log('BabylonViewer: Model loaded successfully');
        setIsLoading(false);
        isLoadingRef.current = false;

        // Force re-application of materials now that the model is loaded.
        // We can reuse the logic from the config useEffect by checking the current configRef/config.
        // But for safety, let's just manually trigger a material update if we have a config.
        try {
          // Re-resolve model config using the fix we added earlier
          const isFilename = selectedModel.includes('.glb') || selectedModel.includes('.gltf');
          let mCfg = isFilename ? null : (GARMENT_MODELS as any)[selectedModel];
          if (isFilename && !mCfg) {
            mCfg = Object.values(GARMENT_MODELS).find(
              (m) => m.url && m.url.endsWith(selectedModel),
            );
          }

          if (config) {
            if (mCfg && mCfg.panels) {
              if (mCfg.panels.body && mCfg.panels.body.length > 0) {
                applyBabylonPanelMaterial(
                  mCfg.panels.body,
                  config.body ? (config.body.color ?? null) : null,
                  config.body ? (config.body.texture ?? null) : null,
                );
              }
              if (mCfg.panels.sleeves && mCfg.panels.sleeves.length > 0) {
                applyBabylonPanelMaterial(
                  mCfg.panels.sleeves,
                  config.sleeves ? (config.sleeves.color ?? null) : null,
                  config.sleeves ? (config.sleeves.texture ?? null) : null,
                  config.sleeves ? (config.sleeves.textureScale ?? undefined) : undefined,
                );
              }
              if (mCfg.panels.neckTrim && mCfg.panels.neckTrim.length > 0) {
                applyBabylonPanelMaterial(
                  mCfg.panels.neckTrim,
                  config.neckTrim ? (config.neckTrim.color ?? null) : null,
                  config.neckTrim ? (config.neckTrim.texture ?? null) : null,
                  config.neckTrim ? (config.neckTrim.textureScale ?? undefined) : undefined,
                );
              }
            }
            // Also apply to 'cloth' meshes as fallback
            const clothNames = modelRootRef.current
              .getChildMeshes()
              .filter((m) => ((m.name || '') + '').toLowerCase().includes('cloth'))
              .map((m) => m.name);
            if (clothNames.length > 0) {
              applyBabylonPanelMaterial(
                clothNames,
                config.body ? (config.body.color ?? null) : null,
                config.body ? (config.body.texture ?? null) : null,
                config.body ? (config.body.textureScale ?? undefined) : undefined,
              );
            }
          }
        } catch (e) {
          console.warn('BabylonViewer: failed to re-apply materials after load', e);
        }
      } catch (err) {
        console.error('BabylonViewer: Error loading model:', err);
        isLoadingRef.current = false;
        // Check if still mounted before fallback attempts
        if (!isMountedRef.current || !scene || scene.isDisposed) return;

        // Last-chance fallbacks using Babylon's inference and forced plugin with absolute URL
        try {
          const container = await SceneLoader.LoadAssetContainerAsync(rootUrl, file, scene);

          if (!isMountedRef.current || !scene || scene.isDisposed) {
            container.dispose();
            return;
          }

          container.addAllToScene();
          setIsLoading(false);
          isLoadingRef.current = false;
        } catch (err2) {
          if (!isMountedRef.current || !scene || scene.isDisposed) return;

          try {
            const abs2 = new URL(rootUrl + file, window.location.origin).toString();
            const forcedAbs = await SceneLoader.LoadAssetContainerAsync(
              abs2,
              undefined as any,
              scene,
              undefined,
              undefined,
              '.gltf',
            );

            if (!isMountedRef.current || !scene || scene.isDisposed) {
              forcedAbs.dispose();
              return;
            }

            forcedAbs.addAllToScene();
            setIsLoading(false);
            isLoadingRef.current = false;
          } catch (e) {
            // final log

            console.error('Failed to load model with Babylon:', e);
            setIsLoading(false);
            isLoadingRef.current = false;
          }
        }
      }
    };

    load();

    return () => {
      // Mark component as unmounted to prevent async operations from continuing
      isMountedRef.current = false;

      console.log('BabylonViewer: Cleanup called, isLoadingRef:', isLoadingRef.current);

      try {
        window.removeEventListener('resize', resize);
        resizeObserver?.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
      } catch (e) {
        // ignore
      }

      // Stop render loop before disposing
      try {
        if (engine) {
          engine.stopRenderLoop();
        }
      } catch (e) {
        // ignore
      }

      // Wait a bit if loading to allow cleanup
      if (isLoadingRef.current) {
        console.log('BabylonViewer: Waiting for load to complete before cleanup...');
        isLoadingRef.current = false;
      }

      // Safely attempt to restore saved visibility on cleanup using available refs
      try {
        if (modelRootRef.current) {
          const meshes = modelRootRef.current.getChildMeshes();
          meshes.forEach((m) => {
            try {
              const key = m.uniqueId;
              if (savedVisibilityRef.current.has(key)) {
                m.isVisible = !!savedVisibilityRef.current.get(key);
              }
            } catch (e) {
              // ignore per-mesh failures
            }
          });
          savedVisibilityRef.current.clear();
        }
      } catch (e) {
        // ignore cleanup visibility failures
      }

      // Dispose scene and engine
      try {
        if (scene && !scene.isDisposed) {
          scene.dispose();
        }
      } catch (e) {
        // ignore
      }
      try {
        if (engine && !engine.isDisposed) {
          engine.dispose();
        }
      } catch (e) {
        // ignore
      }
    };
  }, [selectedModel]); // Removed autoRotate - it's tracked via autoRotateRef to avoid scene recreation

  return (
    <div ref={wrapperRef} className="absolute inset-0" style={{ backgroundColor: 'transparent' }}>
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ backgroundColor: 'transparent' }}
      />

      {/* Loading Overlay */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-background/90 backdrop-blur-md z-20"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.4, type: 'spring' }}
              className="relative"
            >
              {/* Animated ring */}
              <div className="w-20 h-20 rounded-full border-4 border-slate-200 dark:border-slate-700" />
              <motion.div
                className="absolute inset-0 w-20 h-20 rounded-full border-4 border-transparent border-t-purple-500 border-r-pink-500"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
                  {loadingProgress}%
                </span>
              </div>
            </motion.div>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-4 text-sm text-muted-foreground"
            >
              Loading 3D model...
            </motion.p>
            {/* Progress bar */}
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 200, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-4 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden"
            >
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                initial={{ width: '0%' }}
                animate={{ width: `${loadingProgress}%` }}
                transition={{ duration: 0.3 }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedModel && !isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="rounded-xl border border-border bg-card px-4 py-3 text-center shadow-lg">
            <p className="text-sm font-medium text-foreground">Start by choosing a design</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select neck, sleeve, and skirt options to preview your garment.
            </p>
          </div>
        </div>
      )}

      {/* Recording Indicator */}
      {isRecording && (
        <div className="absolute top-4 left-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-20 flex items-center gap-2 animate-pulse">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
          <span className="font-semibold">Recording...</span>
        </div>
      )}

      {/* View Controls Overlay - Compact on mobile, expanded on desktop */}
      <div className="absolute top-4 right-4 z-10 flex flex-col items-end gap-2">
        {/* Toggle Button for Mobile/Desktop */}
        <button
          onClick={() => setShowViewControls(!showViewControls)}
          className="h-10 w-10 flex items-center justify-center rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-lg text-slate-600 dark:text-slate-400 hover:text-primary transition-colors hover:scale-105 active:scale-95"
          title={showViewControls ? 'Close Options' : 'View Options'}
        >
          {showViewControls ? <X className="h-5 w-5" /> : <Settings2 className="h-5 w-5" />}
        </button>

        {/* Panel */}
        {showViewControls && (
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-2 space-y-2 w-[160px] md:w-[200px] md:p-3 md:space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 origin-top-right">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide flex justify-between items-center">
              <span>View Options</span>
            </h3>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-900 dark:text-white">
                Auto-rotate
              </span>
              <button
                type="button"
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                  autoRotate ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
                onClick={() => onAutoRotateChange && onAutoRotateChange(!autoRotate)}
                title={autoRotate ? 'Disable auto-rotate' : 'Enable auto-rotate'}
                aria-label={autoRotate ? 'Disable auto-rotate' : 'Enable auto-rotate'}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${
                    autoRotate ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-900 dark:text-white">Show body</span>
              <button
                type="button"
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                  showBody ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
                onClick={() => onShowBodyChange && onShowBodyChange(!showBody)}
                title={showBody ? 'Hide body model' : 'Show body model'}
                aria-label={showBody ? 'Hide body model' : 'Show body model'}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${
                    showBody ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="border-t border-slate-200 dark:border-slate-700 pt-3 space-y-2">
              <button
                type="button"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg transition-colors text-sm font-medium"
                onClick={() => {
                  const canvas = canvasRef.current;
                  const engine = engineRef.current;
                  if (canvas && engine) {
                    const originalWidth = engine.getRenderWidth();
                    const originalHeight = engine.getRenderHeight();
                    const targetWidth = 3840;
                    const targetHeight = 2160;

                    engine.setSize(targetWidth, targetHeight);
                    sceneRef.current?.render();

                    canvas.toBlob(
                      (blob) => {
                        if (blob) {
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `garment-${Date.now()}.png`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }
                        engine.setSize(originalWidth, originalHeight);
                      },
                      'image/png',
                      1.0,
                    );
                  }
                }}
              >
                <Camera className="h-4 w-4" />
                <span>Screenshot</span>
              </button>

              <button
                type="button"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg transition-colors text-sm font-medium"
                onClick={toggleFullscreen}
              >
                {isFullscreen ? (
                  <>
                    <Minimize className="h-4 w-4" />
                    <span>Exit Full</span>
                  </>
                ) : (
                  <>
                    <Maximize className="h-4 w-4" />
                    <span>Full Screen</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm font-medium ${
                  isRecording
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white'
                }`}
                onClick={() => {
                  if (isRecording) {
                    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
                      mediaRecorderRef.current.stop();
                    }
                  } else {
                    setShowRecordingDialog(true);
                  }
                }}
              >
                <Video className="h-4 w-4" />
                <span>{isRecording ? 'Stop' : 'Record'}</span>
              </button>

              <div className="flex justify-center pt-1">
                <ThemeToggle />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recording Settings Dialog */}
      <RecordingSettingsDialog
        isOpen={showRecordingDialog}
        onClose={() => setShowRecordingDialog(false)}
        onStart={startRecording}
      />

      {/* Advanced Recording Border - Only around 3D canvas */}
      {isRecording && (
        <div className="absolute inset-0 pointer-events-none z-40">
          <RecordingBorder isRecording={isRecording} progress={recordingProgress} />
        </div>
      )}
    </div>
  );
};

// Memoize to prevent re-renders when parent state changes don't affect the viewer
export default memo(BabylonViewer);
