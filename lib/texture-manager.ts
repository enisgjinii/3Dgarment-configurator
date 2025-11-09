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

// Generate pattern data URLs
const createDotsPattern = (size: number = 50, dotSize: number = 10) => {
  const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="${size / 2}" cy="${size / 2}" r="${dotSize}" fill="black"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createVerticalStripesPattern = (width: number = 40, stripeWidth: number = 20) => {
  const svg = `<svg width="${width}" height="${width}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${stripeWidth}" height="${width}" fill="black"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createHorizontalStripesPattern = (width: number = 40, stripeWidth: number = 20) => {
  const svg = `<svg width="${width}" height="${width}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${width}" height="${stripeWidth}" fill="black"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createCheckerPattern = (size: number = 40) => {
  const half = size / 2;
  const svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="${half}" height="${half}" fill="black"/>
    <rect x="${half}" y="${half}" width="${half}" height="${half}" fill="black"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

const createFloralPattern = () => {
  const svg = `<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
    <circle cx="50" cy="50" r="8" fill="#ff69b4"/>
    <circle cx="50" cy="35" r="6" fill="#ff1493"/>
    <circle cx="65" cy="50" r="6" fill="#ff1493"/>
    <circle cx="50" cy="65" r="6" fill="#ff1493"/>
    <circle cx="35" cy="50" r="6" fill="#ff1493"/>
  </svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

export const TEXTURE_PRESETS: TexturePreset[] = [
  // Fabric textures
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
    category: 'fabric',
  },
  {
    name: 'Sky',
    url: '/textures/sky.png',
    preview: '/textures/sky.png',
    category: 'fabric',
  },
  // Pattern textures
  {
    name: 'Small Polka Dots',
    url: createDotsPattern(50, 8),
    preview: createDotsPattern(50, 8),
    scale: { x: 8, y: 8 },
    category: 'pattern',
  },
  {
    name: 'Large Polka Dots',
    url: createDotsPattern(80, 20),
    preview: createDotsPattern(80, 20),
    scale: { x: 6, y: 6 },
    category: 'pattern',
  },
  {
    name: 'Vertical Stripes',
    url: createVerticalStripesPattern(40, 20),
    preview: createVerticalStripesPattern(40, 20),
    scale: { x: 6, y: 6 },
    category: 'pattern',
  },
  {
    name: 'Horizontal Stripes',
    url: createHorizontalStripesPattern(40, 20),
    preview: createHorizontalStripesPattern(40, 20),
    scale: { x: 6, y: 6 },
    category: 'pattern',
  },
  {
    name: 'Checkered',
    url: createCheckerPattern(40),
    preview: createCheckerPattern(40),
    scale: { x: 8, y: 8 },
    category: 'pattern',
  },
  {
    name: 'Floral',
    url: createFloralPattern(),
    preview: createFloralPattern(),
    scale: { x: 4, y: 4 },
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
