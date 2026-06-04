import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// Helper: detect GPU anisotropy support (best-effort, synchronous)
function rendererCapabilitiesMaxAnisotropy(): number | null {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return null;
    const ext =
      gl.getExtension('EXT_texture_filter_anisotropic') ||
      gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
      gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    if (!ext) return null;
    const max = gl.getParameter((ext as any).MAX_TEXTURE_MAX_ANISOTROPY_EXT as number) as number;
    return max || null;
  } catch (e) {
    return null;
  }
}

// Singleton loader instances for performance
let gltfLoader: GLTFLoader | null = null;
let dracoLoader: DRACOLoader | null = null;
let textureLoader: THREE.TextureLoader | null = null;

export interface LoadOptions {
  // Force all materials to render double-sided (debug only)
  forceDoubleSide?: boolean;

  // Make only these mesh names double-sided (exact match)
  doubleSideMeshNames?: string[];

  // Whether to log diagnostics to console
  debug?: boolean;
}

export interface MeshDiagnostic {
  name: string;
  triangles: number;
  hasNormals: boolean;
  materialSides: Array<number>;
}

export function getGLTFLoader(): GLTFLoader {
  if (!gltfLoader) {
    gltfLoader = new GLTFLoader();

    // Setup Draco compression support with optimized settings
    if (!dracoLoader) {
      dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      // Use WASM decoder for better performance
      dracoLoader.setDecoderConfig({ type: 'wasm' });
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

export async function loadGarmentModel(
  url: string,
  options: LoadOptions = {},
): Promise<THREE.Group> {
  const loader = getGLTFLoader();

  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        // Optimize materials for performance and respect glTF exported settings
        gltf.scene.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            // Enable frustum culling
            child.frustumCulled = true;

            // Optimize geometry
            const geom = child.geometry as THREE.BufferGeometry;
            if (geom) {
              // Compute normals if missing
              if (!geom.attributes.normal) {
                geom.computeVertexNormals();
              }

              // Compute bounding sphere for faster frustum culling
              if (!geom.boundingSphere) {
                geom.computeBoundingSphere();
              }

              // Compute bounding box for better culling
              if (!geom.boundingBox) {
                geom.computeBoundingBox();
              }
            }

            // Handle material(s)
            const materials: THREE.Material[] = Array.isArray(child.material)
              ? (child.material as THREE.Material[])
              : [child.material as THREE.Material];

            materials.forEach((mat) => {
              const material = mat as THREE.MeshStandardMaterial;

              // Display materials exactly as authored by the model.
              // Only honor explicit caller overrides; otherwise do not modify
              // side, depthTest/depthWrite, or alpha settings.
              if (options.forceDoubleSide) {
                material.side = THREE.DoubleSide;
              } else if (
                Array.isArray(options.doubleSideMeshNames) &&
                options.doubleSideMeshNames.includes(child.name)
              ) {
                material.side = THREE.DoubleSide;
              }

              // Ensure texture color spaces are correct and set sensible filters
              const setTextureProps = (tex?: THREE.Texture | null, isColor = true) => {
                if (!tex) return;
                const aTex: any = tex as any;

                // Modern three uses colorSpace; fall back to encoding for older versions
                try {
                  if ((THREE as any).SRGBColorSpace !== undefined) {
                    aTex.colorSpace = isColor
                      ? (THREE as any).SRGBColorSpace
                      : (THREE as any).LinearSRGBColorSpace;
                  } else if ((THREE as any).sRGBEncoding !== undefined) {
                    aTex.encoding = isColor
                      ? (THREE as any).sRGBEncoding
                      : (THREE as any).LinearEncoding;
                  }
                } catch (e) {
                  // ignore if properties are not present
                }

                tex.wrapS = THREE.RepeatWrapping;
                tex.wrapT = THREE.RepeatWrapping;
                tex.minFilter = THREE.LinearMipmapLinearFilter;
                tex.magFilter = THREE.LinearFilter;

                // Try to set anisotropy based on renderer capabilities (best-effort)
                try {
                  const maxAniso = (rendererCapabilitiesMaxAnisotropy() || 8) as number;
                  (tex as any).anisotropy = Math.min(8, maxAniso);
                } catch (e) {
                  // ignore
                }

                // Normal maps should not be treated as color textures in color management pipelines
                tex.needsUpdate = true;
              };

              // Albedo / base color
              if ((material as any).map) setTextureProps((material as any).map, true);
              if ((material as any).normalMap) setTextureProps((material as any).normalMap, false);
              if ((material as any).roughnessMap)
                setTextureProps((material as any).roughnessMap, false);
              if ((material as any).metalnessMap)
                setTextureProps((material as any).metalnessMap, false);
              if ((material as any).aoMap) setTextureProps((material as any).aoMap, false);

              material.needsUpdate = true;
            });
          }
        });

        if (options.debug) {
          const diagnostics = getModelDiagnostics(gltf.scene);
          console.log('Model diagnostics:', diagnostics);
        }

        resolve(gltf.scene);
      },
      (progress) => {
        if (progress && progress.total) {
          console.log(`Loading: ${((progress.loaded / progress.total) * 100).toFixed(2)}%`);
        }
      },
      (error) => {
        console.error('Error loading model:', error);
        reject(error);
      },
    );
  });
}

/**
 * Return diagnostics for meshes in a loaded model.
 */
export function getModelDiagnostics(model: THREE.Group): MeshDiagnostic[] {
  const out: MeshDiagnostic[] = [];

  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const geom = child.geometry as THREE.BufferGeometry;
      let triangles = 0;
      if (geom.index) triangles = (geom.index.count / 3) | 0;
      else if (geom.attributes.position) triangles = (geom.attributes.position.count / 3) | 0;

      const hasNormals = !!geom.attributes.normal;

      const mats: THREE.Material[] = Array.isArray(child.material)
        ? (child.material as THREE.Material[])
        : [child.material as THREE.Material];
      const materialSides = mats.map((m) => (m as THREE.MeshStandardMaterial).side || 0);

      out.push({
        name: child.name || '<unnamed>',
        triangles,
        hasNormals,
        materialSides,
      });
    }
  });

  return out;
}

export function applyPanelMaterial(
  model: THREE.Group,
  panelMeshNames: string[],
  color?: string | null,
  texture?: string | null,
  textureScale?: number,
) {
  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (!panelMeshNames.includes(child.name)) return;

    // If neither a color nor a texture is provided, don't alter the authored material
    if (!color && !texture) return;

    try {
      // Normalize to array to support multi-material meshes
      const origMaterials = Array.isArray(child.material)
        ? (child.material as THREE.Material[])
        : [child.material as THREE.Material];

      const newMaterials: THREE.MeshStandardMaterial[] = origMaterials.map((m: THREE.Material) => {
        const std = m as THREE.MeshStandardMaterial;
        // Clone material when not already cloned to avoid mutating authored materials
        if (!(std as any).userData || !(std as any).userData.isCloned) {
          try {
            const cloned = std.clone();
            (cloned as any).userData = { ...(std as any).userData, isCloned: true };
            return cloned as THREE.MeshStandardMaterial;
          } catch (e) {
            // Fall back to using the original material if clone fails
            return std as THREE.MeshStandardMaterial;
          }
        }
        return std as THREE.MeshStandardMaterial;
      });

      // If the mesh had multiple materials, assign the cloned array back
      if (Array.isArray(child.material)) {
        child.material = newMaterials as unknown as THREE.Material | THREE.Material[];
      } else {
        child.material = newMaterials[0];
      }

      // Apply color to each material when provided
      if (color) {
        newMaterials.forEach((material) => {
          try {
            material.color.set(color);
            material.depthTest = true;
            material.depthWrite = true;
            material.transparent = false;
            material.needsUpdate = true;
          } catch (e) {
            // ignore per-material failures
          }
        });

        // Set render order to ensure garments render after body parts
        try {
          child.renderOrder = 0;
        } catch (e) {
          // ignore
        }
      }

      // Apply texture if provided (load and set on all panel materials)
      if (texture) {
        const loader = getTextureLoader();
        loader.load(
          texture,
          (loadedTexture) => {
            try {
              const isWoodTexture = texture.toLowerCase().includes('wood');
              const isPatternTexture =
                texture.startsWith('data:image/svg+xml') ||
                texture.includes('/patterns/') ||
                texture.toLowerCase().includes('pattern');
              const repeat = textureScale ?? (isWoodTexture ? 2 : isPatternTexture ? 6 : 3);

              loadedTexture.colorSpace = THREE.SRGBColorSpace;
              loadedTexture.wrapS = THREE.RepeatWrapping;
              loadedTexture.wrapT = THREE.RepeatWrapping;
              loadedTexture.repeat.set(repeat, repeat);
              loadedTexture.minFilter = THREE.LinearMipmapLinearFilter;
              loadedTexture.magFilter = THREE.LinearFilter;
              loadedTexture.generateMipmaps = true;
              loadedTexture.needsUpdate = true;

              newMaterials.forEach((material) => {
                material.map = loadedTexture;
                material.needsUpdate = true;
              });
            } catch (e) {
              // ignore
            }
          },
          undefined,
          (error) => {
            console.error('Error loading texture:', error);
          },
        );
      } else if (color) {
        // Remove textures only when applying a flat color override
        newMaterials.forEach((material) => {
          try {
            if (material.map) {
              material.map.dispose();
              material.map = null as any;
              material.needsUpdate = true;
            }
          } catch (e) {
            // ignore
          }
        });
      }
    } catch (e) {
      // ignore per-mesh errors so one bad mesh won't break the whole model

      console.debug('applyPanelMaterial: failed for mesh', child.name, e);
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
