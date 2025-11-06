/**
 * React hook for 3D performance optimization
 */

import { useEffect, useRef, useState } from 'react';
import { get3DOptimizer } from '@/lib/3d-performance-optimizer';
import { detectDeviceCapabilities, type DeviceCapabilities, type PerformanceSettings } from '@/lib/performance-utils';

export function use3DPerformance() {
    const [capabilities, setCapabilities] = useState<DeviceCapabilities | null>(null);
    const [settings, setSettings] = useState<PerformanceSettings | null>(null);
    const optimizer = useRef(get3DOptimizer());

    useEffect(() => {
        const caps = detectDeviceCapabilities();
        const opts = optimizer.current.getSettings();

        setCapabilities(caps);
        setSettings(opts);

        // Log performance info in development
        if (process.env.NODE_ENV === 'development') {
            console.log('3D Performance Settings:', {
                tier: caps.tier,
                isMobile: caps.isMobile,
                deviceMemory: caps.deviceMemory,
                cores: caps.hardwareConcurrency,
                settings: opts,
            });
        }
    }, []);

    return {
        capabilities,
        settings,
        optimizer: optimizer.current,
        isLowEnd: capabilities?.tier === 'low',
        isMobile: capabilities?.isMobile || false,
        shouldReduceQuality: capabilities?.tier === 'low' || capabilities?.isMobile,
    };
}

/**
 * Hook for adaptive FPS monitoring
 */
export function useAdaptiveFPS(targetFPS = 60) {
    const [currentFPS, setCurrentFPS] = useState(60);
    const [shouldReduceQuality, setShouldReduceQuality] = useState(false);
    const frameTimesRef = useRef<number[]>([]);
    const lastFrameRef = useRef(performance.now());

    useEffect(() => {
        let animationId: number;

        const measureFPS = () => {
            const now = performance.now();
            const delta = now - lastFrameRef.current;
            lastFrameRef.current = now;

            // Record frame time
            frameTimesRef.current.push(delta);

            // Keep only last 60 frames
            if (frameTimesRef.current.length > 60) {
                frameTimesRef.current.shift();
            }

            // Calculate average FPS every 60 frames
            if (frameTimesRef.current.length === 60) {
                const avgDelta = frameTimesRef.current.reduce((a, b) => a + b, 0) / 60;
                const fps = 1000 / avgDelta;

                setCurrentFPS(Math.round(fps));
                setShouldReduceQuality(fps < targetFPS * 0.8);

                // Reset for next measurement
                frameTimesRef.current = [];
            }

            animationId = requestAnimationFrame(measureFPS);
        };

        animationId = requestAnimationFrame(measureFPS);

        return () => {
            if (animationId) {
                cancelAnimationFrame(animationId);
            }
        };
    }, [targetFPS]);

    return {
        currentFPS,
        shouldReduceQuality,
        isPerformanceGood: currentFPS >= targetFPS * 0.9,
    };
}

/**
 * Hook for model preloading
 */
export function useModelPreload(modelUrl: string, priority = 50) {
    const [isPreloaded, setIsPreloaded] = useState(false);

    useEffect(() => {
        // Create prefetch link
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.as = 'fetch';
        link.href = modelUrl;
        link.crossOrigin = 'anonymous';

        link.onload = () => setIsPreloaded(true);

        document.head.appendChild(link);

        return () => {
            document.head.removeChild(link);
        };
    }, [modelUrl]);

    return isPreloaded;
}
