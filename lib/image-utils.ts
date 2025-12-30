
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
                    0.85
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
