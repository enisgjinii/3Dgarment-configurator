"use client";

import { useEffect, useRef } from 'react';
import type { FC } from 'react';
import { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, Color4, SceneLoader, MeshBuilder, StandardMaterial, Color3, TransformNode, AbstractMesh, AssetsManager, AssetContainer } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';

export interface BabylonViewerProps {
  selectedModel: string; // glb/gltf filename under public/models
  autoRotate?: boolean;
}

const BabylonViewer: FC<BabylonViewerProps> = ({ selectedModel, autoRotate = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const sceneRef = useRef<Scene | null>(null);
  const modelRootRef = useRef<TransformNode | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: false, disableWebGL2Support: false });
    engineRef.current = engine;

    const scene = new Scene(engine);
    sceneRef.current = scene;
    scene.clearColor = new Color4(1, 1, 1, 1);

    const camera = new ArcRotateCamera('camera', Math.PI / 2, Math.PI / 2.5, 3.5, new Vector3(0, 1.2, 0), scene);
    camera.lowerRadiusLimit = 1.0;
    camera.upperRadiusLimit = 50;
    camera.attachControl(canvas, true);

    // Soft studio lighting
    new HemisphericLight('hemi1', new Vector3(0, 1, 0), scene);

    // Simple podium (optional)
    const podium = MeshBuilder.CreateCylinder('podium', { diameter: 2.0, height: 0.12, tessellation: 64 }, scene);
    podium.position = new Vector3(0, 0.06, 0);
    const podiumMat = new StandardMaterial('podiumMat', scene);
    podiumMat.diffuseColor = new Color3(0.96, 0.96, 0.96);
    podium.material = podiumMat;
    podium.isPickable = false;

    // Container to optionally rotate model
    const modelRoot = new TransformNode('modelRoot', scene);
    modelRootRef.current = modelRoot;

    const resize = () => engine.resize();
    window.addEventListener('resize', resize);

    engine.runRenderLoop(() => {
      if (autoRotate && modelRootRef.current) {
        modelRootRef.current.addRotation(0, engine.getDeltaTime() * 0.001, 0);
      }
      scene.render();
    });

    return () => {
      window.removeEventListener('resize', resize);
      scene.dispose();
      engine.dispose();
      engineRef.current = null;
      sceneRef.current = null;
      modelRootRef.current = null;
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
    <div className="flex-1 relative bg-white">
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
};

export default BabylonViewer;
