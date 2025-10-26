"use client"

import { useEffect, useState } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { Badge } from "@/components/ui/badge"

export function PerformanceMonitor() {
  const [fps, setFps] = useState(60)
  const [drawCalls, setDrawCalls] = useState(0)
  const [triangles, setTriangles] = useState(0)
  const { gl } = useThree()

  useFrame(() => {
    const info = gl.info
    setDrawCalls(info.render.calls)
    setTriangles(info.render.triangles)
  })

  useEffect(() => {
    let lastTime = performance.now()
    let frames = 0

    const measureFPS = () => {
      frames++
      const currentTime = performance.now()

      if (currentTime >= lastTime + 1000) {
        setFps(Math.round((frames * 1000) / (currentTime - lastTime)))
        frames = 0
        lastTime = currentTime
      }

      requestAnimationFrame(measureFPS)
    }

    const rafId = requestAnimationFrame(measureFPS)
    return () => cancelAnimationFrame(rafId)
  }, [])

  // Only show in development
  if (process.env.NODE_ENV !== "development") return null

  return (
    <div className="absolute top-4 left-4 flex gap-2 z-10">
      <Badge variant={fps >= 55 ? "default" : fps >= 30 ? "secondary" : "destructive"}>{fps} FPS</Badge>
      <Badge variant="outline">{drawCalls} Calls</Badge>
      <Badge variant="outline">{(triangles / 1000).toFixed(1)}K Tris</Badge>
    </div>
  )
}
