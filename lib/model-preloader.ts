/**
 * Model Preloader - Intelligently preload 3D models
 */

interface PreloadQueueItem {
    url: string;
    priority: number;
    loaded: boolean;
}

class ModelPreloader {
    private static instance: ModelPreloader;
    private queue: PreloadQueueItem[] = [];
    private loading = new Set<string>();
    private loaded = new Set<string>();
    private maxConcurrent = 2;
    private cache = new Map<string, any>();

    static getInstance(): ModelPreloader {
        if (!ModelPreloader.instance) {
            ModelPreloader.instance = new ModelPreloader();
        }
        return ModelPreloader.instance;
    }

    /**
     * Add model to preload queue
     */
    preload(url: string, priority = 0) {
        // Skip if already loaded or loading
        if (this.loaded.has(url) || this.loading.has(url)) {
            return;
        }

        // Check if already in queue
        const existing = this.queue.find(item => item.url === url);
        if (existing) {
            // Update priority if higher
            if (priority > existing.priority) {
                existing.priority = priority;
                this.sortQueue();
            }
            return;
        }

        // Add to queue
        this.queue.push({ url, priority, loaded: false });
        this.sortQueue();
        this.processQueue();
    }

    /**
     * Preload multiple models
     */
    preloadMultiple(urls: string[], priority = 0) {
        urls.forEach(url => this.preload(url, priority));
    }

    /**
     * Check if model is loaded
     */
    isLoaded(url: string): boolean {
        return this.loaded.has(url);
    }

    /**
     * Get cached model
     */
    getCached(url: string): any | null {
        return this.cache.get(url) || null;
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
        this.loaded.clear();
    }

    /**
     * Sort queue by priority (highest first)
     */
    private sortQueue() {
        this.queue.sort((a, b) => b.priority - a.priority);
    }

    /**
     * Process preload queue
     */
    private async processQueue() {
        // Check if we can load more
        if (this.loading.size >= this.maxConcurrent || this.queue.length === 0) {
            return;
        }

        // Get next item
        const item = this.queue.shift();
        if (!item) return;

        // Mark as loading
        this.loading.add(item.url);

        try {
            // Use link prefetch for better browser caching
            await this.prefetchModel(item.url);

            // Mark as loaded
            this.loaded.add(item.url);
            item.loaded = true;
        } catch (error) {
            console.warn(`Failed to preload model: ${item.url}`, error);
        } finally {
            // Remove from loading set
            this.loading.delete(item.url);

            // Process next item
            this.processQueue();
        }
    }

    /**
     * Prefetch model using link tag
     */
    private prefetchModel(url: string): Promise<void> {
        return new Promise((resolve, reject) => {
            // Check if already prefetched
            const existing = document.querySelector(`link[href="${url}"]`);
            if (existing) {
                resolve();
                return;
            }

            // Create prefetch link
            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.as = 'fetch';
            link.href = url;
            link.crossOrigin = 'anonymous';

            link.onload = () => resolve();
            link.onerror = () => reject(new Error(`Failed to prefetch: ${url}`));

            document.head.appendChild(link);

            // Timeout after 10 seconds
            setTimeout(() => resolve(), 10000);
        });
    }
}

export const modelPreloader = ModelPreloader.getInstance();

/**
 * Preload models based on current view
 */
export function preloadNearbyModels(currentModel: string, allModels: string[]) {
    const currentIndex = allModels.indexOf(currentModel);

    if (currentIndex === -1) return;

    // Preload current model with highest priority
    modelPreloader.preload(currentModel, 100);

    // Preload adjacent models with medium priority
    if (currentIndex > 0) {
        modelPreloader.preload(allModels[currentIndex - 1], 50);
    }
    if (currentIndex < allModels.length - 1) {
        modelPreloader.preload(allModels[currentIndex + 1], 50);
    }

    // Preload next 2 models with low priority
    if (currentIndex < allModels.length - 2) {
        modelPreloader.preload(allModels[currentIndex + 2], 10);
    }
    if (currentIndex > 1) {
        modelPreloader.preload(allModels[currentIndex - 2], 10);
    }
}

/**
 * Preload all models in background (low priority)
 */
export function preloadAllModels(models: string[]) {
    models.forEach(model => modelPreloader.preload(model, 1));
}
