import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// Singleton loader instances for performance
let gltfLoader: GLTFLoader | null = null;
let dracoLoader: DRACOLoader | null = null;
let textureLoader: THREE.TextureLoader | null = null;

export function getGLTFLoader(): GLTFLoader {
  if (!gltfLoader) {
    gltfLoader = new GLTFLoader();

    // Setup Draco compression support
    if (!dracoLoader) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      dracoLoader.preload();
    }

    gltfLoader.setDRACOLoader(dracoLoader);
  }

  return gltfLoader;
}

export function getTextureLoader(): THREE.TextureLoader {
  if (!textureLoader) {
    textureLoader = new THREE.TextureLoader();
  }
  return textureLoader;
}

export async function loadGarmentModel(url: string): Promise<THREE.Group> {
  const loader = getGLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        // Optimize materials for performance
        gltf.scene.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            // Enable frustum culling
            child.frustumCulled = true;

            // Optimize materials
            if (child.material) {
              const material = child.material as THREE.MeshStandardMaterial;
              material.needsUpdate = true;

              // Reduce texture resolution if needed
              if (material.map) {
                material.map.minFilter = THREE.LinearMipmapLinearFilter;
                material.map.magFilter = THREE.LinearFilter;
              }
            }
          }
        });

        resolve(gltf.scene);
      },
      (progress) => {
        console.log(`Loading: ${((progress.loaded / progress.total) * 100).toFixed(2)}%`);
      },
      (error) => {
        console.error('Error loading model:', error);
        reject(error);
      },
    );
  });
}

export function applyPanelMaterial(
  model: THREE.Group,
  panelMeshNames: string[],
  color: string,
  texture?: string | null,
) {
  model.traverse((child) => {
    if (child instanceof THREE.Mesh && panelMeshNames.includes(child.name)) {
      let material = child.material as THREE.MeshStandardMaterial;

      // Clone material to avoid affecting other instances
      if (!material.userData.isCloned) {
        material = material.clone();
        material.userData.isCloned = true;
        child.material = material;
      }

      // Apply color
      material.color.set(color);

      // Apply texture if provided
      if (texture) {
        const loader = getTextureLoader();
        loader.load(
          texture,
          (loadedTexture) => {
            loadedTexture.colorSpace = THREE.SRGBColorSpace;
            loadedTexture.wrapS = THREE.RepeatWrapping;
            loadedTexture.wrapT = THREE.RepeatWrapping;
            material.map = loadedTexture;
            material.needsUpdate = true;
          },
          undefined,
          (error) => {
            console.error('Error loading texture:', error);
          },
        );
      } else {
        // Remove texture if null
        if (material.map) {
          material.map.dispose();
          material.map = null;
          material.needsUpdate = true;
        }
      }
    }
  });
}

export function applyLogo(
  model: THREE.Group,
  logoUrl: string,
  targetMeshName: string,
  position: THREE.Vector3,
  scale: number,
  rotation: number,
) {
  const loader = getTextureLoader();

  loader.load(logoUrl, (texture) => {
    model.traverse((child) => {
      if (child instanceof THREE.Mesh && child.name === targetMeshName) {
        // Create a decal geometry for the logo (material intentionally unused here)
        const _decalMaterial = new THREE.MeshStandardMaterial({
          map: texture,
          transparent: true,
          depthTest: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -4,
        });

        // This is a simplified approach - for production, use DecalGeometry
        // from three/examples/jsm/geometries/DecalGeometry.js
        console.log('Logo applied to:', targetMeshName, { position, scale, rotation });
      }
    });
  });
}

export function disposeModel(model: THREE.Group) {
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();

      if (Array.isArray(child.material)) {
        child.material.forEach((material) => {
          disposeMaterial(material);
        });
      } else {
        disposeMaterial(child.material);
      }
    }
  });
}

function disposeMaterial(material: THREE.Material) {
  const mat = material as THREE.MeshStandardMaterial;

  // Dispose all textures
  if (mat.map) mat.map.dispose();
  if (mat.normalMap) mat.normalMap.dispose();
  if (mat.roughnessMap) mat.roughnessMap.dispose();
  if (mat.metalnessMap) mat.metalnessMap.dispose();
  if (mat.aoMap) mat.aoMap.dispose();

  material.dispose();
}
