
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
