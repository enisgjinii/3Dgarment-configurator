'use client';

import { useEffect, useRef } from 'react';

interface RecordingBorderProps {
    isRecording: boolean;
    progress: number; // 0 to 1
}

type ArcSegment = { type: 'arc'; x: number; y: number; r: number; start: number; end: number };
type LineSegment = { type: 'line'; x1: number; y1: number; x2: number; y2: number };
type Segment = ArcSegment | LineSegment;

export function RecordingBorder({ isRecording, progress }: RecordingBorderProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number | undefined>(undefined);

    useEffect(() => {
        if (!isRecording) {
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
            return;
        }

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Set canvas size to match parent container (3D viewer area)
        const resize = () => {
            const parent = canvas.parentElement;
            if (parent) {
                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;
            }
        };
        resize();
        window.addEventListener('resize', resize);

        let offset = 0;
        const animate = () => {
            if (!ctx || !canvas) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const borderWidth = 8;
            const cornerRadius = 20;
            const padding = 4;

            // Calculate perimeter
            const width = canvas.width - padding * 2;
            const height = canvas.height - padding * 2;
            const perimeter = (width + height) * 2;

            // Snake length based on progress
            const snakeLength = perimeter * Math.min(progress, 1);

            // Create gradient for snake
            const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
            gradient.addColorStop(0, '#ef4444');
            gradient.addColorStop(0.5, '#f97316');
            gradient.addColorStop(1, '#ec4899');

            ctx.strokeStyle = gradient;
            ctx.lineWidth = borderWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ef4444';

            // Draw rounded rectangle path
            ctx.beginPath();

            // Start from top-left, going clockwise
            const x = padding;
            const y = padding;
            const w = width;
            const h = height;
            const r = cornerRadius;

            // Calculate path segments
            const segments: Segment[] = [
                { type: 'arc', x: x + r, y: y + r, r, start: Math.PI, end: Math.PI * 1.5 },
                { type: 'line', x1: x + r, y1: y, x2: x + w - r, y2: y },
                { type: 'arc', x: x + w - r, y: y + r, r, start: Math.PI * 1.5, end: 0 },
                { type: 'line', x1: x + w, y1: y + r, x2: x + w, y2: y + h - r },
                { type: 'arc', x: x + w - r, y: y + h - r, r, start: 0, end: Math.PI * 0.5 },
                { type: 'line', x1: x + w - r, y1: y + h, x2: x + r, y2: y + h },
                { type: 'arc', x: x + r, y: y + h - r, r, start: Math.PI * 0.5, end: Math.PI },
                { type: 'line', x1: x, y1: y + h - r, x2: x, y2: y + r },
            ];

            let currentLength = 0;
            const targetLength = (snakeLength + offset) % perimeter;

            for (const segment of segments) {
                if (segment.type === 'arc') {
                    const arcLength = r * (segment.end - segment.start);
                    if (currentLength + arcLength > targetLength) {
                        const remainingLength = targetLength - currentLength;
                        const angle = segment.start + (remainingLength / arcLength) * (segment.end - segment.start);
                        ctx.arc(segment.x, segment.y, segment.r, segment.start, angle);
                        break;
                    }
                    ctx.arc(segment.x, segment.y, segment.r, segment.start, segment.end);
                    currentLength += arcLength;
                } else {
                    const lineLength = Math.sqrt(
                        Math.pow(segment.x2 - segment.x1, 2) + Math.pow(segment.y2 - segment.y1, 2)
                    );
                    if (currentLength + lineLength > targetLength) {
                        const remainingLength = targetLength - currentLength;
                        const ratio = remainingLength / lineLength;
                        const endX = segment.x1 + (segment.x2 - segment.x1) * ratio;
                        const endY = segment.y1 + (segment.y2 - segment.y1) * ratio;
                        ctx.lineTo(endX, endY);
                        break;
                    }
                    ctx.lineTo(segment.x2, segment.y2);
                    currentLength += lineLength;
                }
            }

            ctx.stroke();

            // Animate offset for flowing effect
            offset += 5;

            animationRef.current = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            window.removeEventListener('resize', resize);
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, [isRecording, progress]);

    if (!isRecording) return null;

    return (
        <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{ mixBlendMode: 'normal' }}
        />
    );
}
