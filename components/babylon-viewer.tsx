"use client";

import { useEffect, useRef } from 'react';
import type { FC } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, Color4, SceneLoader, MeshBuilder, StandardMaterial, Color3, TransformNode, AbstractMesh, AssetsManager, AssetContainer, ImageProcessingConfiguration, Texture } from '@babylonjs/core';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import '@babylonjs/loaders/glTF';
import { GARMENT_MODELS } from '@/lib/garment-models';

export interface BabylonViewerProps {
  selectedModel: string; // glb/gltf filename under public/models
  autoRotate?: boolean;
  showBody?: boolean;
  debugDumpMeshes?: boolean;
}

const BabylonViewer: FC<BabylonViewerProps> = ({ selectedModel, autoRotate = false, showBody = true, debugDumpMeshes = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const modelRootRef = useRef<TransformNode | null>(null);
  const shadowGenRef = useRef<ShadowGenerator | null>(null);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const showBodyRef = useRef<boolean | undefined>(undefined);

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
      // Determine per-model hide substrings when selectedModel is a known key
      const isFilename = selectedModel.includes('.glb') || selectedModel.includes('.gltf');
      const modelCfg = isFilename ? null : (GARMENT_MODELS as any)[selectedModel];
      const perModelHide: string[] = (modelCfg && Array.isArray(modelCfg.hideMeshes) ? modelCfg.hideMeshes : []);
      // Match whole-word body keywords (handles 'Joint (89)', 'JOINT', etc.)
      const bodyNameRE = /\b(?:body|torso|skin|head|face|eye|eyelash|brow|neck|chest|arm|hand|finger|leg|foot|toe|shoulder|hip|thigh|calf|ankle|wrist|elbow|knee|joint|joints|hair|eyebrow|eyelid|iris|pupil|teeth|tongue|mouth|nostril)\b/i;
      const nodeMatchesBody = (node: any) => {
        let n = node;
        while (n) {
          const nm = (n.name || n.id || '') + '';
          if (bodyNameRE.test(nm)) return true;
          if (perModelHide.some((h) => (nm || '').toLowerCase().includes((h || '').toLowerCase()))) return true;
          n = n.parent;
        }
        return false;
      };

      meshes.forEach((m) => {
        if (nodeMatchesBody(m)) {
          m.isVisible = !!showBody;
        }
      });
      // Also ensure specific eye/eyelash meshes are toggled explicitly
  const explicitHideNames = ['eye_l', 'eye_r', 'eye_lashes_l', 'eye_lashes_r', 'eyelash_l', 'eyelash_r', 'eye_l.', 'eye_r.'];
      meshes.forEach((m) => {
        const lname = (m.name || '').toLowerCase();
        if (explicitHideNames.includes(lname)) {
          m.isVisible = !!showBody;
        }
      });
    }
  }, [showBody]);

  useEffect(() => {
    const canvas = canvasRef.current!;
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: false, disableWebGL2Support: false, alpha: true, premultipliedAlpha: false });
  engineRef.current = engine;
  // Make the engine's internal canvas background transparent so the page
  // underneath can show through when the scene clear alpha is 0.
  engine.getRenderingCanvas()?.style.setProperty('background-color', 'transparent', 'important');

  const scene = new Scene(engine);
    sceneRef.current = scene;
  // root URL where model files are served from and the requested file name
  const rootUrl = '/models/';
  const file = selectedModel;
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

    const camera = new ArcRotateCamera('camera', Math.PI / 2, Math.PI / 2.5, 3.5, new Vector3(0, 1.2, 0), scene);
    camera.lowerRadiusLimit = 1.0;
    camera.upperRadiusLimit = 50;
    camera.attachControl(canvas, true);

    // High-quality rendering tweaks
    const setDPR = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      engine.setHardwareScalingLevel(1 / dpr);
    };
    setDPR();

    // Tone mapping (ACES), mild exposure and contrast for nicer highlights
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.exposure = 1.05;
    scene.imageProcessingConfiguration.contrast = 1.02;
    // Apply image processing by post-process when available for consistent color output
    try {
      scene.imageProcessingConfiguration.applyByPostProcess = true;
    } catch (e) {
      // ignore if running on older Babylon versions
    }

    // Subtle post-processing (FXAA) and multi-sampling if supported
    const pipeline = new DefaultRenderingPipeline('defaultPipeline', true, scene, [camera]);
    pipeline.fxaaEnabled = true;
    pipeline.samples = 4;

    // Soft studio lighting
    new HemisphericLight('hemi1', new Vector3(0, 1, 0), scene);
    // Directional light to produce soft shadows
    const dirLight = new DirectionalLight('dir', new Vector3(-0.5, -1.0, -0.4), scene);
    dirLight.position = new Vector3(5, 8, 5);
    // Choose a shadow map size based on device capabilities but prefer higher quality
    const maxTex = engine.getCaps()?.maxTextureSize || 4096;
    const shadowMapSize = Math.min(2048, maxTex);
    const shadowGen = new ShadowGenerator(shadowMapSize, dirLight);
    shadowGen.useBlurExponentialShadowMap = true;
    // Higher blur kernel yields softer, more natural shadows (costlier)
    shadowGen.blurKernel = 64;
    // Use kernel blur if available for smoother results
    try {
      // newer Babylon versions offer useKernelBlur/kernel
      (shadowGen as any).useKernelBlur = true;
      (shadowGen as any).kernel = 32;
    } catch (e) {
      // ignore if not present
    }
    shadowGen.transparencyShadow = true;
    shadowGenRef.current = shadowGen;

    // Simple podium (optional)
  const podium = MeshBuilder.CreateCylinder('podium', { diameter: 2.0, height: 0.12, tessellation: 64 }, scene);
  // Place podium so its top sits at y=0, keeping it under the model without overlap
  podium.position = new Vector3(0, -0.06, 0);
    const podiumMat = new StandardMaterial('podiumMat', scene);
    podiumMat.diffuseColor = new Color3(0.96, 0.96, 0.96);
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

    engine.runRenderLoop(() => {
      // read latest autoRotate from ref so toggling the prop doesn't require
      // recreating the engine or render-loop.
      if (autoRotateRef.current && modelRootRef.current) {
        modelRootRef.current.addRotation(0, engine.getDeltaTime() * 0.001, 0);
      }
      scene.render();
    });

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
        // eslint-disable-next-line no-console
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
        // Strategy:
        // 1) Peek the first bytes to detect true GLB vs JSON glTF (some files are mislabeled .glb but are JSON)
        // 2) Load accordingly:
        //    - GLB: normal LoadAssetContainerAsync(rootUrl, file)
        //    - JSON glTF: fetch full text and load via data: URI, forcing the .gltf plugin so external .bin resolves via rootUrl

        const abs = new URL(rootUrl + file, window.location.origin).toString();

        let isBinaryGLB = false;
        try {
          const headResp = await fetch(abs);
          const headBuf = await headResp.arrayBuffer();
          if (headBuf.byteLength >= 4) {
            const magic = new DataView(headBuf).getUint32(0, true);
            // GLB header magic is 0x46546C67 ('glTF' in little-endian)
            isBinaryGLB = magic === 0x46546c67;
          }
        } catch {
          // If peeking fails, fall back to normal loader path below
        }

        let container: AssetContainer | null = null;
        if (isBinaryGLB) {
          container = await SceneLoader.LoadAssetContainerAsync(rootUrl, file, scene);
          container.addAllToScene();
        } else {
          // Treat as JSON glTF: fetch text and load as data URI with forced .gltf plugin
          const textResp = await fetch(abs);
          const gltfText = await textResp.text();
          const dataUri = 'data:' + gltfText;
          container = await SceneLoader.LoadAssetContainerAsync(
            rootUrl,
            dataUri,
            scene,
            undefined,
            undefined,
            '.gltf',
          );
          container.addAllToScene();
        }

        if (!modelRootRef.current) return;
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
            t.anisotropicFilteringLevel = Math.min(8, maxAniso);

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
            const isNonColor = /normal|roughness|metal|metalness|ao|emissive|height|displacement|bump/.test(lname);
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

  // Ensure the scene has a simple environment for PBR/Irradiance if none provided
        try {
          // createDefaultEnvironment will create an environmentTexture suitable for PBR on supported Babylon versions
            if (typeof (scene as any).createDefaultEnvironment === 'function') {
            // Disable the generated skybox so it doesn't draw an opaque background
            // behind the model. We still allow generation of an environmentTexture
            // for PBR lighting when available.
            const envHelper = (scene as any).createDefaultEnvironment({ createGround: false, createSkybox: false });
            if (envHelper) {
              // Some Babylon versions attach the environmentTexture directly to the scene
              if ((envHelper as any).environmentTexture) {
                scene.environmentTexture = (envHelper as any).environmentTexture;
              }
              // Ensure there is at least a basic scene.environmentTexture
              if (!scene.environmentTexture && (envHelper as any).generatedScene && (envHelper as any).generatedScene.environmentTexture) {
                scene.environmentTexture = (envHelper as any).generatedScene.environmentTexture;
              }
              scene.environmentIntensity = 1.0;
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
        const perModelHide: string[] = (modelCfg && Array.isArray(modelCfg.hideMeshes) ? modelCfg.hideMeshes : []);

        // Ensure body / eye visibility matches the current toggle right after load
        try {
          const show = typeof showBodyRef.current === 'undefined' ? true : !!showBodyRef.current;
          // Use regex-based ancestor-aware matching to catch nodes like "Joint (89)"
          const bodyNameRE = /\b(?:body|torso|skin|head|face|eye|eyelash|brow|neck|chest|arm|hand|finger|leg|foot|toe|shoulder|hip|thigh|calf|ankle|wrist|elbow|knee|joint|joints|hair|eyebrow|eyelid|iris|pupil|teeth|tongue|mouth|nostril)\b/i;
          const explicitHideNames = ['eye_l', 'eye_r', 'eye_lashes_l', 'eye_lashes_r', 'eyelash_l', 'eyelash_r'];
          const nodeMatchesBody = (node: any) => {
            let n = node;
            while (n) {
              const nm = (n.name || n.id || '') + '';
              if (bodyNameRE.test(nm)) return true;
              if (perModelHide.some((h) => (nm || '').toLowerCase().includes((h || '').toLowerCase()))) return true;
              n = n.parent;
            }
            return false;
          };

          meshes.forEach((m) => {
            const lname = (m.name || '').toLowerCase();
            const lnameNorm = lname.replace(/[^a-z0-9]+/g, '_');
            const isExplicit = explicitHideNames.includes(lname) || explicitHideNames.includes(lnameNorm) || perModelHide.some((h) => lname.includes((h || '').toLowerCase()));
            if (isExplicit || nodeMatchesBody(m)) {
              m.isVisible = show;
            }
          });

          // Development-only dump of mesh names and parent chains to help identify
          // edge-case naming where exporters include odd tokens like "Joint (89)".
          try {
            if (debugDumpMeshes && process.env.NODE_ENV === 'development') {
              // eslint-disable-next-line no-console
              console.debug('BABYLON-MESH-DUMP for', selectedModel);
              meshes.forEach((m) => {
                const chain: string[] = [];
                let n: any = m;
                while (n) {
                  chain.unshift((n.name || n.id || '').toString());
                  n = n.parent;
                }
                // eslint-disable-next-line no-console
                console.debug('mesh:', (m.name || m.id || '<unnamed>'), 'chain:', chain.join(' > '));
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

          modelRootRef.current.position = new Vector3(-center.x, -min.y, -center.z);

          const camera = scene.activeCamera as ArcRotateCamera;
          const maxDim = Math.max(size.x, size.y, size.z);
          camera.radius = Math.max(3.5, maxDim * 1.8);
          camera.target = new Vector3(0, size.y * 0.5, 0);
        }
      } catch (err) {
        // Last-chance fallbacks using Babylon's inference and forced plugin with absolute URL
        try {
          const container = await SceneLoader.LoadAssetContainerAsync(rootUrl, file, scene);
          container.addAllToScene();
        } catch (err2) {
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
            forcedAbs.addAllToScene();
          } catch (e) {
            // final log
            // eslint-disable-next-line no-console
            console.error('Failed to load model with Babylon:', e);
          }
        }
      }
    };

    load();

    return () => {
      try {
        window.removeEventListener('resize', resize);
      } catch (e) {
        // ignore
      }
      try {
        scene.dispose();
      } catch (e) {
        // ignore
      }
      try {
        engine.dispose();
      } catch (e) {
        // ignore
      }

      // Safely attempt to toggle visibility on cleanup using available refs
      try {
        if (modelRootRef.current) {
          const meshes = modelRootRef.current.getChildMeshes();
          const explicitHideNames = ['eye_l', 'eye_r', 'eye_lashes_l', 'eye_lashes_r', 'eyelash_l', 'eyelash_r'];

          // Determine per-model hide substrings when selectedModel is a known key
          const isFilename = selectedModel.includes('.glb') || selectedModel.includes('.gltf');
          const modelCfg = isFilename ? null : (GARMENT_MODELS as any)[selectedModel];
          const perModelHide: string[] = (modelCfg && Array.isArray(modelCfg.hideMeshes) ? modelCfg.hideMeshes : []);

          const bodyNameRE = /\b(?:body|torso|skin|head|face|eye|eyelash|brow|neck|chest|arm|hand|finger|leg|foot|toe|shoulder|hip|thigh|calf|ankle|wrist|elbow|knee|joint|joints)\b/i;
          const nodeMatchesBodyOrModelHide = (node: any) => {
            let n = node;
            while (n) {
              const nm = (n.name || n.id || '') + '';
              if (bodyNameRE.test(nm)) return true;
              if (perModelHide.some((h) => (nm || '').toLowerCase().includes((h || '').toLowerCase()))) return true;
              n = n.parent;
            }
            return false;
          };

          meshes.forEach((m) => {
            const lname = (m.name || '').toLowerCase();
            const lnameNorm = lname.replace(/[^a-z0-9]+/g, '_');
            const isExplicit = explicitHideNames.includes(lname) || explicitHideNames.includes(lnameNorm);
            if (isExplicit || nodeMatchesBodyOrModelHide(m)) {
              m.isVisible = !!showBodyRef.current;
            }
          });
        }
      } catch (e) {
        // ignore cleanup visibility failures
      }
    };
  }, [selectedModel, autoRotate]);

  return (
    <div ref={wrapperRef} className="flex-1 relative" style={{ backgroundColor: 'transparent' }}>
      <canvas ref={canvasRef} className="w-full h-full" style={{ backgroundColor: 'transparent' }} />
    </div>
  );
};

export default BabylonViewer;
