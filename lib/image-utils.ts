export const flattenPatternImage = (url: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        // Fill white background to handle transparency
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Draw image on top
        ctx.drawImage(img, 0, 0);
        // Return as data URL
        resolve(canvas.toDataURL('image/png'));
      } catch (e) {
        // If canvas is tainted or other error, fallback to original
        resolve(url);
      }
    };
    img.onerror = () => {
      // Fallback to original URL on error
      resolve(url);
    };
  });
};

interface CanvasPreviewOptions {
  maxDimension?: number;
  mimeType?: 'image/jpeg' | 'image/png' | 'image/webp';
  quality?: number;
  maxDataUrlLength?: number;
  backgroundColor?: string;
}

export const captureCanvasPreview = ({
  maxDimension = 960,
  mimeType = 'image/jpeg',
  quality = 0.82,
  maxDataUrlLength = 1_200_000,
  backgroundColor = '#ffffff',
}: CanvasPreviewOptions = {}): string | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const sourceCanvas = document.querySelector('canvas');
  if (!(sourceCanvas instanceof HTMLCanvasElement)) {
    return null;
  }

  const sourceWidth = sourceCanvas.width || sourceCanvas.clientWidth;
  const sourceHeight = sourceCanvas.height || sourceCanvas.clientHeight;

  if (!sourceWidth || !sourceHeight) {
    return null;
  }

  const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
  const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
  const targetHeight = Math.max(1, Math.round(sourceHeight * scale));
  const previewCanvas = document.createElement('canvas');

  previewCanvas.width = targetWidth;
  previewCanvas.height = targetHeight;

  const ctx = previewCanvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  try {
    if (mimeType !== 'image/png') {
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    } else {
      ctx.clearRect(0, 0, targetWidth, targetHeight);
    }

    ctx.drawImage(sourceCanvas, 0, 0, targetWidth, targetHeight);

    let dataUrl = previewCanvas.toDataURL(mimeType, quality);

    if (dataUrl.length > maxDataUrlLength && mimeType !== 'image/jpeg') {
      dataUrl = previewCanvas.toDataURL('image/jpeg', 0.78);
    }

    if (dataUrl.length > maxDataUrlLength) {
      return null;
    }

    return dataUrl;
  } catch (error) {
    console.warn('Failed to capture canvas preview:', error);
    return null;
  }
};

export const generateThumbnail = (file: File, size: number = 256): Promise<File> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        // Calculate aspect ratio
        let width = img.width;
        let height = img.height;
        let x = 0;
        let y = 0;

        // Center crop to square
        if (width > height) {
          x = (width - height) / 2;
          width = height;
        } else {
          y = (height - width) / 2;
          height = width;
        }

        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to get canvas context'));
          return;
        }

        // Fill white background (useful for transparent pngs converted to jpeg)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);

        // Draw cropped and resized image
        ctx.drawImage(img, x, y, width, height, 0, 0, size, size);

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const fileName = file.name.split('.')[0] + '_thumb.jpg';
              const thumbFile = new File([blob], fileName, { type: 'image/jpeg' });
              resolve(thumbFile);
            } else {
              reject(new Error('Failed to create blob'));
            }
          },
          'image/jpeg',
          0.85,
        );
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(img.src);
      }
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(img.src);
      reject(e);
    };
  });
};
