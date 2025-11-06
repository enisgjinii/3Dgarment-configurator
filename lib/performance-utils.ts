/**
 * Performance optimization utilities for 3D model loading
 */

// Detect device capabilities
export interface DeviceCapabilities {
    tier: 'low' | 'medium' | 'high';
    isMobile: boolean;
    deviceMemory: number;
    hardwareConcurrency: number;
    maxTextureSize: number;
    supportsWebGL2: boolean;
}

export function detectDeviceCapabilities(): DeviceCapabilities {
    const ua = navigator.userAgent || '';
    const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(ua);

    // Get device memory (in GB)
    const deviceMemory = (navigator as any).deviceMemory || 4;

    // Get CPU cores
    const hardwareConcurrency = navigator.hardwareConcurrency || 4;

    // Detect WebGL capabilities
    let maxTextureSize = 2048;
    let supportsWebGL2 = false;

    try {
        const canvas = document.createElement('canvas');
        const gl2 = canvas.getContext('webgl2');
        const gl = gl2 || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

        if (gl2) {
            supportsWebGL2 = true;
        }

        if (gl) {
            maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        }
    } catch (e) {
        // Fallback values
    }

    // Determine performance tier
    let tier: 'low' | 'medium' | 'high' = 'medium';

    if (isMobile || deviceMemory <= 2 || hardwareConcurrency <= 2) {
        tier = 'low';
    } else if (deviceMemory >= 8 && hardwareConcurrency >= 8) {
        tier = 'high';
    }

    return {
        tier,
        isMobile,
        deviceMemory,
        hardwareConcurrency,
        maxTextureSize,
        supportsWebGL2,
    };
}

// Get optimal settings based on device capabilities
export interface PerformanceSettings {
    pixelRatio: number;
    shadowMapSize: number;
    antialias: boolean;
    msaaSamples: number;
    maxAnisotropy: number;
    targetFPS: number;
    enablePostProcessing: boolean;
    textureQuality: 'low' | 'medium' | 'high';
}

export function getOptimalSettings(capabilities: DeviceCapabilities): PerformanceSettings {
    const { tier, isMobile, maxTextureSize } = capabilities;

    const basePixelRatio = window.devicePixelRatio || 1;

    switch (tier) {
        case 'low':
            return {
                pixelRatio: Math.min(basePixelRatio, 1),
                shadowMapSize: Math.min(512, maxTextureSize),
                antialias: false,
                msaaSamples: 0,
                maxAnisotropy: 2,
                targetFPS: 30,
                enablePostProcessing: false,
                textureQuality: 'low',
            };

        case 'medium':
            return {
                pixelRatio: Math.min(basePixelRatio, isMobile ? 1.5 : 2),
                shadowMapSize: Math.min(1024, maxTextureSize),
                antialias: true,
                msaaSamples: 2,
                maxAnisotropy: 4,
                targetFPS: isMobile ? 45 : 60,
                enablePostProcessing: !isMobile,
                textureQuality: 'medium',
            };

        case 'high':
            return {
                pixelRatio: Math.min(basePixelRatio, 2),
                shadowMapSize: Math.min(2048, maxTextureSize),
                antialias: true,
                msaaSamples: 4,
                maxAnisotropy: 8,
                targetFPS: 60,
                enablePostProcessing: true,
                textureQuality: 'high',
            };
    }
}

// Model loading priority queue
export class ModelLoadQueue {
    private queue: Array<{ url: string; priority: number; callback: () => void }> = [];
    private loading = false;
    private maxConcurrent = 2;
    private currentLoading = 0;

    constructor(maxConcurrent = 2) {
        this.maxConcurrent = maxConcurrent;
    }

    add(url: string, priority: number, callback: () => void) {
        this.queue.push({ url, priority, callback });
        this.queue.sort((a, b) => b.priority - a.priority);
        this.processQueue();
    }

    private async processQueue() {
        if (this.currentLoading >= this.maxConcurrent || this.queue.length === 0) {
            return;
        }

        const item = this.queue.shift();
        if (!item) return;

        this.currentLoading++;

        try {
            await item.callback();
        } finally {
            this.currentLoading--;
            this.processQueue();
        }
    }
}

// Adaptive quality manager
export class AdaptiveQualityManager {
    private frameT imes: number[] = [];
    private maxSamples = 60;
    private targetFPS: number;
    private currentQuality: 'low' | 'medium' | 'high' = 'high';

    constructor(targetFPS = 60) {
        this.targetFPS = targetFPS;
    }

    recordFrame(deltaTime: number) {
        this.frameTimes.push(deltaTime);

        if (this.frameTimes.length > this.maxSamples) {
            this.frameTimes.shift();
        }
    }

    getAverageFPS(): number {
        if (this.frameTimes.length === 0) return 60;

        const avgDelta = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
        return 1000 / avgDelta;
    }

    shouldReduceQuality(): boolean {
        const avgFPS = this.getAverageFPS();
        return avgFPS < this.targetFPS * 0.8; // 80% of target
    }

    shouldIncreaseQuality(): boolean {
        const avgFPS = this.getAverageFPS();
        return avgFPS > this.targetFPS * 0.95; // 95% of target
    }

    getCurrentQuality(): 'low' | 'medium' | 'high' {
        return this.currentQuality;
    }

    adjustQuality(): 'low' | 'medium' | 'high' {
        if (this.shouldReduceQuality()) {
            if (this.currentQuality === 'high') {
                this.currentQuality = 'medium';
            } else if (this.currentQuality === 'medium') {
                this.currentQuality = 'low';
            }
        } else if (this.shouldIncreaseQuality()) {
            if (this.currentQuality === 'low') {
                this.currentQuality = 'medium';
            } else if (this.currentQuality === 'medium') {
                this.currentQuality = 'high';
            }
        }

        return this.currentQuality;
    }
}

// Texture compression helper
export function getOptimalTextureFormat(capabilities: DeviceCapabilities): string {
    // Check for compressed texture support
    try {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

        if (gl) {
            // Check for ASTC (best compression, mobile)
            if (gl.getExtension('WEBGL_compressed_texture_astc')) {
                return 'astc';
            }

            // Check for ETC2 (good compression, mobile)
            if (capabilities.supportsWebGL2) {
                return 'etc2';
            }

            // Check for S3TC/DXT (desktop)
            if (gl.getExtension('WEBGL_compressed_texture_s3tc')) {
                return 's3tc';
            }

            // Check for PVRTC (iOS)
            if (gl.getExtension('WEBGL_compressed_texture_pvrtc')) {
                return 'pvrtc';
            }
        }
    } catch (e) {
        // Fallback
    }

    return 'none';
}

// Memory management
export class MemoryManager {
    private static instance: MemoryManager;
    private loadedModels = new Map<string, any>();
    private maxCacheSize = 50 * 1024 * 1024; // 50MB
    private currentCacheSize = 0;

    static getInstance(): MemoryManager {
        if (!MemoryManager.instance) {
            MemoryManager.instance = new MemoryManager();
        }
        return MemoryManager.instance;
    }

    addModel(url: string, model: any, size: number) {
        // Remove old models if cache is full
        while (this.currentCacheSize + size > this.maxCacheSize && this.loadedModels.size > 0) {
            const firstKey = this.loadedModels.keys().next().value;
            const firstModel = this.loadedModels.get(firstKey);
            this.removeModel(firstKey);
        }

        this.loadedModels.set(url, model);
        this.currentCacheSize += size;
    }

    getModel(url: string): any | null {
        return this.loadedModels.get(url) || null;
    }

    removeModel(url: string) {
        const model = this.loadedModels.get(url);
        if (model) {
            // Dispose model resources
            if (model.traverse) {
                model.traverse((child: any) => {
                    if (child.geometry) {
                        child.geometry.dispose();
                    }
                    if (child.material) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach((mat: any) => this.disposeMaterial(mat));
                        } else {
                            this.disposeMaterial(child.material);
                        }
                    }
                });
            }

            this.loadedModels.delete(url);
        }
    }

    private disposeMaterial(material: any) {
        if (material.map) material.map.dispose();
        if (material.normalMap) material.normalMap.dispose();
        if (material.roughnessMap) material.roughnessMap.dispose();
        if (material.metalnessMap) material.metalnessMap.dispose();
        if (material.aoMap) material.aoMap.dispose();
        material.dispose();
    }

    clear() {
        this.loadedModels.forEach((_, url) => this.removeModel(url));
        this.currentCacheSize = 0;
    }
}
