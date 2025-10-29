import * as THREE from 'three';

export interface MaterialConfig {
  color: string;
  texture?: THREE.Texture | null;
  roughness?: number;
  metalness?: number;
  normalMap?: THREE.Texture | null;
  aoMap?: THREE.Texture | null;
}

export class MaterialManager {
  private materials: Map<string, THREE.MeshStandardMaterial> = new Map();

  createMaterial(id: string, config: MaterialConfig): THREE.MeshStandardMaterial {
    const material = new THREE.MeshStandardMaterial({
      color: config.color,
      map: config.texture || null,
      roughness: config.roughness ?? 0.7,
      metalness: config.metalness ?? 0.1,
      normalMap: config.normalMap || null,
      aoMap: config.aoMap || null,
    });

    this.materials.set(id, material);
    return material;
  }

  getMaterial(id: string): THREE.MeshStandardMaterial | undefined {
    return this.materials.get(id);
  }

  updateMaterial(id: string, config: Partial<MaterialConfig>): void {
    const material = this.materials.get(id);
    if (!material) return;

    if (config.color) {
      material.color.set(config.color);
    }

    if (config.texture !== undefined) {
      if (material.map) {
        material.map.dispose();
      }
      material.map = config.texture;
    }

    if (config.roughness !== undefined) {
      material.roughness = config.roughness;
    }

    if (config.metalness !== undefined) {
      material.metalness = config.metalness;
    }

    if (config.normalMap !== undefined) {
      if (material.normalMap) {
        material.normalMap.dispose();
      }
      material.normalMap = config.normalMap;
    }

    if (config.aoMap !== undefined) {
      if (material.aoMap) {
        material.aoMap.dispose();
      }
      material.aoMap = config.aoMap;
    }

    material.needsUpdate = true;
  }

  cloneMaterial(id: string, newId: string): THREE.MeshStandardMaterial | undefined {
    const material = this.materials.get(id);
    if (!material) return undefined;

    const cloned = material.clone();
    this.materials.set(newId, cloned);
    return cloned;
  }

  disposeMaterial(id: string): void {
    const material = this.materials.get(id);
    if (!material) return;

    // Dispose textures
    if (material.map) material.map.dispose();
    if (material.normalMap) material.normalMap.dispose();
    if (material.roughnessMap) material.roughnessMap.dispose();
    if (material.metalnessMap) material.metalnessMap.dispose();
    if (material.aoMap) material.aoMap.dispose();

    material.dispose();
    this.materials.delete(id);
  }

  disposeAll(): void {
    this.materials.forEach((material, id) => {
      this.disposeMaterial(id);
    });
    this.materials.clear();
  }

  getMaterialCount(): number {
    return this.materials.size;
  }
}

// Singleton instance
export const materialManager = new MaterialManager();

// Preset material configurations
export const MATERIAL_PRESETS = {
  cotton: {
    roughness: 0.8,
    metalness: 0.0,
  },
  silk: {
    roughness: 0.3,
    metalness: 0.1,
  },
  leather: {
    roughness: 0.6,
    metalness: 0.0,
  },
  denim: {
    roughness: 0.9,
    metalness: 0.0,
  },
  polyester: {
    roughness: 0.5,
    metalness: 0.2,
  },
};
