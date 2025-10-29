/**
 * Utilities for asset compression and optimization
 */

export interface CompressionStats {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
}

/**
 * Compress GLB file using Draco compression
 * This is a placeholder - actual compression should be done during build/upload
 */
export async function compressGLB(file: File): Promise<Blob> {
  // In production, this would use gltf-pipeline or similar
  console.log('GLB compression should be done server-side or during build');
  return file;
}

/**
 * Compress texture image
 */
export async function compressTexture(file: File, maxSize = 2048): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    img.onload = () => {
      let { width, height } = img;

      // Resize if needed
      if (width > maxSize || height > maxSize) {
        const ratio = Math.min(maxSize / width, maxSize / height);
        width *= ratio;
        height *= ratio;
      }

      canvas.width = width;
      canvas.height = height;

      ctx?.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to compress texture'));
          }
        },
        'image/jpeg',
        0.85,
      );
    };

    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/**
 * Calculate file size reduction
 */
export function calculateCompression(original: number, compressed: number): CompressionStats {
  return {
    originalSize: original,
    compressedSize: compressed,
    compressionRatio: ((1 - compressed / original) * 100).toFixed(2) as unknown as number,
  };
}

/**
 * Format bytes to human readable
 */
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}
