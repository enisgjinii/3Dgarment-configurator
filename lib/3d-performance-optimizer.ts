/**
 * Comprehensive 3D Performance Optimizer
 * Optimizes 3D model loading and rendering for both mobile and desktop
 */

import * as THREE from 'three';
import { detectDeviceCapabilities, getOptimalSettings, type DeviceCapabilities, type PerformanceSettings } from './performance-utils';

export class Performance3DOptimizer {
    private capabilities: DeviceCapabilities;
    private settings: PerformanceSettings;
    private modelCache = new Map<string, THREE.Group>();
    private textureCache = new Map<string, THREE.Texture>();

    constructor() {
        this.capabilities = detectDeviceCapabilities();
        this.settings = getOptimalSettings(this.capabilities);
    }

    /**
     * Optimize renderer settings
     */
    optimizeRenderer(renderer: THREE.WebGLRenderer) {
        // Set optimal pixel ratio
        renderer.setPixelRatio(this.settings.pixelRatio);

        // Configure shadow maps
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = this.settings.msaaSamples > 0
            ? THREE.PCFSoftShadowMap
            : THREE.BasicShadowMap;
        renderer.shadowMap.autoUpdate = false; // Manual updates for performance

        // Enable optimizations
        renderer.sortObjects = true;
        renderer.info.autoReset = true;

        // Set power preference
        if (this.capabilities.tier === 'low') {
            renderer.powerPreference = 'low-power';
        }

        // Output encoding for better colors
        renderer.outputEncoding = THREE.sRGBEncoding;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;

        return renderer;
    }

    /**
     * Optimize a loaded 3D model
     */
    optimizeModel(model: THREE.Group): THREE.Group {
        model.traverse((child) => {
            if (child instanceof THREE.Mesh) {
                this.optimizeMesh(child);
            }
        });

        return model;
    }

    /**
     * Optimize individual mesh
     */
    private optimizeMesh(mesh: THREE.Mesh) {
        // Enable frustum culling
        mesh.frustumCulled = true;

        // Optimize geometry
        if (mesh.geometry) {
            this.optimizeGeometry(mesh.geometry as THREE.BufferGeometry);
        }

        // Optimize materials
        if (mesh.material) {
            if (Array.isArray(mesh.material)) {
                mesh.material.forEach(mat => this.optimizeMaterial(mat));
            } else {
                this.optimizeMaterial(mesh.material);
            }
        }

        // Set appropriate render order
        const meshName = mesh.name.toLowerCase();
        if (meshName.includes('body') || meshName.includes('skin')) {
            mesh.renderOrder = -10; // Render body first
        } else if (meshName.includes('cloth') || meshName.includes('garment')) {
            mesh.renderOrder = 10; // Render garments after
        }

        // Enable shadow casting/receiving based on device tier
        if (this.capabilities.tier !== 'low') {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
        }
    }

    /**
     * Optimize geometry
     */
    private optimizeGeometry(geometry: THREE.BufferGeometry) {
        // Compute missing attributes
        if (!geometry.attributes.normal) {
            geometry.computeVertexNormals();
        }

        // Compute bounding volumes for faster culling
        if (!geometry.boundingSphere) {
            geometry.computeBoundingSphere();
        }

        if (!geometry.boundingBox) {
            geometry.computeBoundingBox();
        }

        // Merge vertices if possible (reduces draw calls)
        if (typeof (geometry as any).mergeVertices === 'function') {
            try {
                (geometry as any).mergeVertices();
            } catch (e) {
                // Ignore if not supported
            }
        }

        // Use index buffer if not already indexed
        if (!geometry.index && geometry.attributes.position) {
            try {
                const positions = geometry.attributes.position.array;
                const indices: number[] = [];

                for (let i = 0; i < positions.length / 3; i++) {
                    indices.push(i);
                }

                geometry.setIndex(indices);
            } catch (e) {
                // Ignore if indexing fails
            }
        }
    }

    /**
     * Optimize material
     */
    private optimizeMaterial(material: THREE.Material) {
        const mat = material as THREE.MeshStandardMaterial;

        // Optimize textures
        if (mat.map) this.optimizeTexture(mat.map);
        if (mat.normalMap) this.optimizeTexture(mat.normalMap, false);
        if (mat.roughnessMap) this.optimizeTexture(mat.roughnessMap, false);
        if (mat.metalnessMap) this.optimizeTexture(mat.metalnessMap, false);
        if (mat.aoMap) this.optimizeTexture(mat.aoMap, false);
        if (mat.emissiveMap) this.optimizeTexture(mat.emissiveMap);

        // Set appropriate side rendering
        if (mat.transparent) {
            mat.side = THREE.DoubleSide; // Double-sided for transparent materials
        } else {
            mat.side = THREE.FrontSide; // Front-side only for opaque (faster)
        }

        // Enable depth testing and writing for opaque materials
        if (!mat.transparent) {
            mat.depthTest = true;
            mat.depthWrite = true;
        }

        // Disable features on low-end devices
        if (this.capabilities.tier === 'low') {
            mat.flatShading = true; // Faster rendering
        }

        mat.needsUpdate = true;
    }

    /**
     * Optimize texture
     */
    private optimizeTexture(texture: THREE.Texture, isColorTexture = true) {
        // Set appropriate encoding
        if (isColorTexture) {
            texture.encoding = THREE.sRGBEncoding;
        } else {
            texture.encoding = THREE.LinearEncoding;
        }

        // Set anisotropic filtering
        texture.anisotropy = this.settings.maxAnisotropy;

        // Set appropriate filtering
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;

        // Generate mipmaps if not present
        texture.generateMipmaps = true;

        // Set wrapping
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.needsUpdate = true;
    }

    /**
     * Create optimized lights
     */
    createOptimizedLights(scene: THREE.Scene): {
        ambient: THREE.AmbientLight;
        directional: THREE.DirectionalLight;
    } {
        // Ambient light
        const ambient = new THREE.AmbientLight(0xffffff, 0.5);
        scene.add(ambient);

        // Directional light with shadows
        const directional = new THREE.DirectionalLight(0xffffff, 0.8);
        directional.position.set(5, 10, 7.5);
        directional.castShadow = this.capabilities.tier !== 'low';

        if (directional.castShadow) {
            // Configure shadow map
            directional.shadow.mapSize.width = this.settings.shadowMapSize;
            directional.shadow.mapSize.height = this.settings.shadowMapSize;
            directional.shadow.camera.near = 0.5;
            directional.shadow.camera.far = 50;
            directional.shadow.camera.left = -10;
            directional.shadow.camera.right = 10;
            directional.shadow.camera.top = 10;
            directional.shadow.camera.bottom = -10;

            // Optimize shadow bias
            directional.shadow.bias = -0.0001;
            directional.shadow.normalBias = 0.02;

            // Use PCF filtering for softer shadows
            if (this.capabilities.tier === 'high') {
                directional.shadow.radius = 2;
            }
        }

        scene.add(directional);

        return { ambient, directional };
    }

    /**
     * Get device capabilities
     */
    getCapabilities(): DeviceCapabilities {
        return this.capabilities;
    }

    /**
     * Get performance settings
     */
    getSettings(): PerformanceSettings {
        return this.settings;
    }

    /**
     * Check if should use LOD (Level of Detail)
     */
    shouldUseLOD(): boolean {
        return this.capabilities.tier === 'low' || this.capabilities.isMobile;
    }

    /**
     * Get recommended polygon budget
     */
    getPolygonBudget(): number {
        switch (this.capabilities.tier) {
            case 'low':
                return 50000; // 50k triangles
            case 'medium':
                return 150000; // 150k triangles
            case 'high':
                return 500000; // 500k triangles
            default:
                return 150000;
        }
    }

    /**
     * Dispose of cached resources
     */
    dispose() {
        // Dispose models
        this.modelCache.forEach(model => {
            model.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(mat => mat.dispose());
                        } else {
                            child.material.dispose();
                        }
                    }
                }
            });
        });
        this.modelCache.clear();

        // Dispose textures
        this.textureCache.forEach(texture => texture.dispose());
        this.textureCache.clear();
    }
}

// Singleton instance
let optimizerInstance: Performance3DOptimizer | null = null;

export function get3DOptimizer(): Performance3DOptimizer {
    if (!optimizerInstance) {
        optimizerInstance = new Performance3DOptimizer();
    }
    return optimizerInstance;
}

/**
 * Preload and optimize model
 */
export async function preloadOptimizedModel(url: string): Promise<THREE.Group> {
    const optimizer = get3DOptimizer();

    return new Promise((resolve, reject) => {
        const loader = new THREE.ObjectLoader();

        loader.load(
            url,
            (model) => {
                const optimized = optimizer.optimizeModel(model as THREE.Group);
                resolve(optimized);
            },
            undefined,
            reject
        );
    });
}
