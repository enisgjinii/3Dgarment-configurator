import type { ArcRotateCamera } from '@babylonjs/core';

export interface CameraAnimationController {
    start: () => void;
    stop: () => void;
    update: (deltaTime: number) => void;
}

export function createCameraAnimation(
    camera: ArcRotateCamera,
    type: 'none' | 'orbit' | 'zoom' | 'spiral',
    duration: number
): CameraAnimationController {
    const startAlpha = camera.alpha;
    const startBeta = camera.beta;
    const startRadius = camera.radius;
    let elapsedTime = 0;
    let isRunning = false;

    const update = (deltaTime: number) => {
        if (!isRunning) return;

        elapsedTime += deltaTime;
        const progress = Math.min(elapsedTime / (duration * 1000), 1);

        switch (type) {
            case 'orbit':
                // Full 360-degree rotation
                camera.alpha = startAlpha + (Math.PI * 2 * progress);
                break;

            case 'zoom':
                // Zoom in and out smoothly
                const zoomFactor = Math.sin(progress * Math.PI * 2) * 0.3;
                camera.radius = startRadius * (1 + zoomFactor);
                camera.alpha = startAlpha + (Math.PI * 0.5 * progress);
                break;

            case 'spiral':
                // Spiral motion - rotate while changing height
                camera.alpha = startAlpha + (Math.PI * 3 * progress);
                camera.beta = startBeta + (Math.sin(progress * Math.PI) * 0.3);
                camera.radius = startRadius * (1 + Math.sin(progress * Math.PI) * 0.2);
                break;

            case 'none':
            default:
                // Static camera
                break;
        }
    };

    return {
        start: () => {
            isRunning = true;
            elapsedTime = 0;
        },
        stop: () => {
            isRunning = false;
            camera.alpha = startAlpha;
            camera.beta = startBeta;
            camera.radius = startRadius;
        },
        update,
    };
}
