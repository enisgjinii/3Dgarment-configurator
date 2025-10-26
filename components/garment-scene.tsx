"use client"

import { useRef, useEffect, useState, Suspense } from "react"
import { useFrame } from "@react-three/fiber"
import { useGLTF } from "@react-three/drei"
import type { GarmentConfig } from "@/lib/types/garment"
import { applyPanelMaterial } from "@/lib/garment-loader"
import { GARMENT_MODELS } from "@/lib/garment-models"
import { LogoDecal } from "./logo-decal"
import type { Group } from "three"

interface GarmentSceneProps {
  config: GarmentConfig
  modelKey?: string
}

export function GarmentScene({ config, modelKey = "default" }: GarmentSceneProps) {
  const groupRef = useRef<Group>(null)
  const [modelLoaded, setModelLoaded] = useState(false)

  const modelConfig = GARMENT_MODELS[modelKey]
  const { scene } = useGLTF(modelConfig.url)

  // Clone the scene to allow multiple instances
  const model = scene.clone()

  useEffect(() => {
    if (model) {
      setModelLoaded(true)

      applyPanelMaterial(model, modelConfig.panels.body, config.body.color, config.body.texture)

      applyPanelMaterial(model, modelConfig.panels.sleeves, config.sleeves.color, config.sleeves.texture)

      applyPanelMaterial(model, modelConfig.panels.neckTrim, config.neckTrim.color, config.neckTrim.texture)
    }
  }, [model, config, modelConfig])

  // Subtle rotation animation
  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.2) * 0.1
    }
  })

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {modelLoaded && (
        <>
          <primitive object={model} />
          {config.logo && (
            <Suspense fallback={null}>
              <LogoDecal logo={config.logo} />
            </Suspense>
          )}
        </>
      )}
    </group>
  )
}

export function preloadGarmentModels() {
  Object.values(GARMENT_MODELS).forEach((model) => {
    useGLTF.preload(model.url)
  })
}
