"use client";

import { useEffect, useRef } from 'react';
import type { FC } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, Color4, SceneLoader, MeshBuilder, StandardMaterial, Color3, TransformNode, AbstractMesh, AssetsManager, AssetContainer, ImageProcessingConfiguration } from '@babylonjs/core';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import '@babylonjs/loaders/glTF';

export interface BabylonViewerProps {
  selectedModel: string; // glb/gltf filename under public/models
  autoRotate?: boolean;
  showBody?: boolean;
}

const BabylonViewer: FC<BabylonViewerProps> = ({ selectedModel, autoRotate = false, showBody = true }) => {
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
      const patterns = [
        'body', 'torso', 'skin', 'head', 'face', 'eye', 'eyelash', 'brow',
        'neck', 'chest', 'arm', 'hand', 'finger', 'leg', 'foot', 'toe',
        'shoulder', 'hip', 'thigh', 'calf', 'ankle', 'wrist', 'elbow', 'knee'
      ];
      meshes.forEach((m) => {
        const lname = (m.name || '').toLowerCase();
        const isBody = patterns.some((p) => lname.includes(p));
        if (isBody) m.isVisible = !!showBody;
      });
    }
  }, [showBody]);

  useEffect(() => {
    const canvas = canvasRef.current!;
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: false, disableWebGL2Support: false, alpha: false });
  engineRef.current = engine;
  // Ensure the engine's internal canvas element has a white background so
  // WebGL clears to white even if external CSS tries to make it transparent.
  engine.getRenderingCanvas()?.style.setProperty('background-color', '#ffffff', 'important');

  const scene = new Scene(engine);
    sceneRef.current = scene;
    scene.clearColor = new Color4(1, 1, 1, 1);

    // Ensure the page and canvas background are white for a clean studio look
    const prevHtmlBg = typeof document !== 'undefined' ? document.documentElement.style.backgroundColor : '';
    const prevBodyBg = typeof document !== 'undefined' ? document.body.style.backgroundColor : '';
    if (typeof document !== 'undefined') {
      document.documentElement.style.backgroundColor = '#ffffff';
      document.body.style.backgroundColor = '#ffffff';
    }
    // Force the canvas CSS background to white (use !important to override global styles)
    if (canvas) {
      // Force the canvas to be opaque white so the viewer shows a consistent studio
      // background regardless of global theme variables.
      canvas.style.setProperty('background-color', '#ffffff', 'important');
      // ensure canvas covers its container and has no gaps
      canvas.style.display = 'block';
    }

    // Make the wrapper container opaque white as well. This is intended to be a
    // permanent visual style for the viewer area (not removed on unmount).
    if (wrapperRef.current) {
      wrapperRef.current.style.setProperty('background-color', '#ffffff', 'important');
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

    // Tone mapping (ACES) and mild exposure for nicer highlights
    scene.imageProcessingConfiguration.toneMappingEnabled = true;
    scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
    scene.imageProcessingConfiguration.exposure = 1.05;

    // Subtle post-processing (FXAA) and multi-sampling if supported
    const pipeline = new DefaultRenderingPipeline('defaultPipeline', true, scene, [camera]);
    pipeline.fxaaEnabled = true;
    pipeline.samples = 4;

    // Soft studio lighting
    new HemisphericLight('hemi1', new Vector3(0, 1, 0), scene);
    // Directional light to produce soft shadows
    const dirLight = new DirectionalLight('dir', new Vector3(-0.5, -1.0, -0.4), scene);
    dirLight.position = new Vector3(5, 8, 5);
    const shadowGen = new ShadowGenerator(1024, dirLight);
    shadowGen.useBlurExponentialShadowMap = true;
    shadowGen.blurKernel = 32;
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

    return () => {
      window.removeEventListener('resize', resize);
      scene.dispose();
      engine.dispose();
      if (typeof document !== 'undefined') {
        document.documentElement.style.backgroundColor = prevHtmlBg || '';
        document.body.style.backgroundColor = prevBodyBg || '';
      }
      // Note: we intentionally do NOT remove the inline white background from
      // the canvas/wrapper so the viewer remains white even after unmount/mount
      // cycles. Page-level background changes (document/html/body) are still
      // restored to their previous values above.
      engineRef.current = null;
      sceneRef.current = null;
      modelRootRef.current = null;
      shadowGenRef.current?.dispose();
      shadowGenRef.current = null;
    };
  }, []);

  // Load model when selection changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    // Clear previous model children
    if (modelRootRef.current) {
      modelRootRef.current.getChildren().forEach((n) => (n as any).dispose?.());
    }

  const rootUrl = '/models/';
  const file = selectedModel;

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

        // Improve texture quality globally
        scene.textures.forEach((t) => (t.anisotropicFilteringLevel = Math.min(8, scene.getEngine().getCaps().maxAnisotropy)));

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
  }, [selectedModel, autoRotate]);

  return (
    <div ref={wrapperRef} className="flex-1 relative bg-white" style={{ backgroundColor: '#ffffff' }}>
      <canvas ref={canvasRef} className="w-full h-full bg-white" style={{ backgroundColor: '#ffffff' }} />
    </div>
  );
};

export default BabylonViewer;
