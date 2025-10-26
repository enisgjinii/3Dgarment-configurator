"use client"

import { Suspense, useEffect, useState } from "react"
import { Canvas } from "@react-three/fiber"
import { OrbitControls, Environment, ContactShadows, Preload } from "@react-three/drei"
import { GarmentScene } from "./garment-scene"
import { PerformanceMonitor } from "./performance-monitor"
import { Spinner } from "./ui/spinner"
import type { GarmentConfig } from "@/lib/types/garment"

interface LazyCanvasProps {
  config: GarmentConfig
  selectedModel: string
}

export function LazyCanvas({ config, selectedModel }: LazyCanvasProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Lazy load canvas when component mounts
    const timer = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(timer)
  }, [])

  if (!isVisible) {
    return (
      <div className="flex-1 relative flex items-center justify-center bg-muted">
        <div className="flex flex-col items-center gap-4">
          <Spinner className="w-8 h-8" />
          <p className="text-sm text-muted-foreground">Initializing 3D viewer...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 relative">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          alpha: false,
          stencil: false,
          depth: true,
        }}
        dpr={[1, 2]}
        frameloop="demand"
        performance={{ min: 0.5 }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} castShadow={false} />
          <directionalLight position={[-10, -10, -5]} intensity={0.3} castShadow={false} />

          <Environment preset="studio" />

          <GarmentScene config={config} modelKey={selectedModel} />

          <ContactShadows position={[0, -1.5, 0]} opacity={0.4} scale={10} blur={2} far={4} />

          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={3}
            maxDistance={8}
            maxPolarAngle={Math.PI / 2}
            enableDamping
            dampingFactor={0.05}
            makeDefault
          />

          <Preload all />
        </Suspense>

        <PerformanceMonitor />
      </Canvas>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <Suspense
          fallback={
            <div className="flex flex-col items-center gap-4 bg-background/80 backdrop-blur-sm p-8 rounded-lg">
              <Spinner className="w-8 h-8" />
              <p className="text-sm text-muted-foreground">Loading 3D model...</p>
            </div>
          }
        />
      </div>
    </div>
  )
}
