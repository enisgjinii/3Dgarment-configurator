import * as THREE from 'three';

interface TextureCache {
  [key: string]: THREE.Texture;
}

interface TexturePreset {
  name: string;
  url: string;
  preview: string;
  scale?: { x: number; y: number };
  category: 'fabric' | 'pattern' | 'custom';
}

export const TEXTURE_PRESETS: TexturePreset[] = [
  {
    name: 'Wood',
    url: '/textures/wood.jpg',
    preview: '/textures/wood.jpg',
    category: 'fabric',
  },
  {
    name: 'Asphalt',
    url: '/textures/asphalt.png',
    preview: '/textures/asphalt.png',
    category: 'fabric',
  },
  {
    name: 'Sand',
    url: '/textures/sand.jpg',
    preview: '/textures/sand.jpg',
    category: 'fabric',
  },
  {
    name: 'Grass',
    url: '/textures/grass.png',
    preview: '/textures/grass.png',
    scale: { x: 2, y: 2 },
    category: 'pattern',
  },
  {
    name: 'Sky',
    url: '/textures/sky.png',
    preview: '/textures/sky.png',
    category: 'pattern',
  },
];

class TextureManager {
  private cache: TextureCache = {};
  private loader: THREE.TextureLoader;

  constructor() {
    this.loader = new THREE.TextureLoader();
  }

  async loadTexture(
    url: string,
    options?: { scale?: { x: number; y: number } },
  ): Promise<THREE.Texture> {
    // Return cached texture if available
    if (this.cache[url]) {
      return this.cache[url];
    }

    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (texture) => {
          // Configure texture
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;

          // Apply scale if provided
          if (options?.scale) {
            texture.repeat.set(options.scale.x, options.scale.y);
          }

          // Optimize texture
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.generateMipmaps = true;

          // Cache the texture
          this.cache[url] = texture;

          resolve(texture);
        },
        undefined,
        (error) => {
          console.error('Error loading texture:', error);
          reject(error);
        },
      );
    });
  }

  getTexture(url: string): THREE.Texture | undefined {
    return this.cache[url];
  }

  preloadTextures(urls: string[]): Promise<THREE.Texture[]> {
    return Promise.all(urls.map((url) => this.loadTexture(url)));
  }

  disposeTexture(url: string): void {
    const texture = this.cache[url];
    if (texture) {
      texture.dispose();
      delete this.cache[url];
    }
  }

  disposeAll(): void {
    Object.values(this.cache).forEach((texture) => texture.dispose());
    this.cache = {};
  }

  getCacheSize(): number {
    return Object.keys(this.cache).length;
  }
}

// Singleton instance
export const textureManager = new TextureManager();

// Preload common textures
export function preloadCommonTextures(): void {
  const urls = TEXTURE_PRESETS.map((preset) => preset.url);
  textureManager.preloadTextures(urls).catch((error) => {
    console.error('Failed to preload textures:', error);
  });
}

// Get textures by category
export function getTexturesByCategory(category: TexturePreset['category']): TexturePreset[] {
  return TEXTURE_PRESETS.filter((preset) => preset.category === category);
}
