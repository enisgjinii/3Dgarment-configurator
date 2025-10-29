'use client';

import { useEffect, useState, useRef } from 'react';
import { Badge } from '@/components/ui/badge';
import * as THREE from 'three';

interface PerformanceMonitorProps {
  gl?: THREE.WebGLRenderer;
  // when true, show the monitor even in production — useful for on-demand diagnostics
  visible?: boolean;
}

export function PerformanceMonitor({ gl, visible }: PerformanceMonitorProps) {
  const [fps, setFps] = useState(60);
  const [drawCalls, setDrawCalls] = useState(0);
  const [triangles, setTriangles] = useState(0);
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  // Only show in development unless explicitly requested via `visible` prop
  // (this allows runtime toggling of the overlay for diagnostics)
  if (process.env.NODE_ENV !== 'development' && !visible) return null;

  // Update performance metrics
  useEffect(() => {
    let animationFrameId: number;

    const updateMetrics = () => {
      // Update FPS
      frameCount.current++;
      const currentTime = performance.now();

      if (currentTime >= lastTime.current + 1000) {
        setFps(Math.round((frameCount.current * 1000) / (currentTime - lastTime.current)));
        frameCount.current = 0;
        lastTime.current = currentTime;
      }

      // Update WebGL stats if renderer is provided
      if (gl) {
        const info = gl.info;
        setDrawCalls(info.render.calls);
        setTriangles(info.render.triangles);
      }

      animationFrameId = requestAnimationFrame(updateMetrics);
    };

    animationFrameId = requestAnimationFrame(updateMetrics);

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [gl, visible]);

  return (
    <div className="absolute top-4 left-4 flex gap-2 z-10">
      <Badge variant={fps >= 55 ? 'default' : fps >= 30 ? 'secondary' : 'destructive'}>
        {fps} FPS
      </Badge>
      <Badge variant="outline">{drawCalls} Calls</Badge>
      <Badge variant="outline">{(triangles / 1000).toFixed(1)}K Tris</Badge>
    </div>
  );
}
