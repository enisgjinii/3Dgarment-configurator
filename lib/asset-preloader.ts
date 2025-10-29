import { preloadCommonTextures } from './texture-manager';
import { GARMENT_MODELS } from './garment-models';

/**
 * Preload critical assets for faster initial render
 */
export async function preloadCriticalAssets(): Promise<void> {
  const promises: Promise<void>[] = [];

  // Preload default model
  const defaultModel = GARMENT_MODELS.default;
  if (defaultModel) {
    promises.push(
      fetch(defaultModel.url, { method: 'HEAD' })
        .then(() => console.log('Default model preloaded'))
        .catch((err) => console.warn('Failed to preload default model:', err)),
    );
  }

  // Preload common textures
  promises.push(
    preloadCommonTextures()
      .then(() => console.log('Common textures preloaded'))
      .catch((err) => console.warn('Failed to preload textures:', err)),
  );

  await Promise.allSettled(promises);
}

/**
 * Preload assets in the background (non-blocking)
 */
export function preloadBackgroundAssets(): void {
  // Preload all models except default
  Object.entries(GARMENT_MODELS).forEach(([key, model]) => {
    if (key !== 'default') {
      fetch(model.url, { method: 'HEAD' }).catch(() => {
        // Silent fail for background preloading
      });
    }
  });
}

/**
 * Check if browser supports WebGL 2
 */
export function checkWebGLSupport(): { supported: boolean; version: number } {
  const canvas = document.createElement('canvas');

  const gl2 = canvas.getContext('webgl2');
  if (gl2) {
    return { supported: true, version: 2 };
  }

  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (gl) {
    return { supported: true, version: 1 };
  }

  return { supported: false, version: 0 };
}

/**
 * Get device performance tier
 */
export function getPerformanceTier(): 'high' | 'medium' | 'low' {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

  if (!gl) return 'low';

  // Check for high-end GPU
  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
  if (debugInfo) {
    const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
    if (renderer.includes('NVIDIA') || renderer.includes('AMD') || renderer.includes('Apple')) {
      return 'high';
    }
  }

  // Check device memory (if available)
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory) {
    if (memory >= 8) return 'high';
    if (memory >= 4) return 'medium';
    return 'low';
  }

  // Default to medium
  return 'medium';
}
