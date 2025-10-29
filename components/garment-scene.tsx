"use client"

import { useRef, useEffect, useState, Suspense, useLayoutEffect } from "react"
import { useFrame, useThree } from "@react-three/fiber"
import { useGLTF } from "@react-three/drei"
import * as THREE from "three"
import type { GarmentConfig } from "@/lib/types/garment"
import { applyPanelMaterial } from "@/lib/garment-loader"
import { GARMENT_MODELS } from "@/lib/garment-models"
import { LogoDecal } from "./logo-decal"
import { Podium } from "./podium"
import type { Group } from "three"

interface GarmentSceneProps {
  config: GarmentConfig
  modelKey?: string
  showGrid?: boolean
}

export function GarmentScene({ config, modelKey = "default", showGrid = false }: GarmentSceneProps) {
  const groupRef = useRef<Group>(null)
  const modelRef = useRef<THREE.Group | null>(null)
  const [modelLoaded, setModelLoaded] = useState(false)
  const { camera } = useThree()

  // Check if modelKey is a predefined model or a filename
  const isFilename = modelKey.includes('.glb') || modelKey.includes('.gltf')
  const modelConfig = isFilename ? {
    url: `/models/${modelKey}`,
    panels: GARMENT_MODELS.default.panels, // Use default panels for new models
    materialIds: GARMENT_MODELS.default.materialIds
  } : GARMENT_MODELS[modelKey] || GARMENT_MODELS.default

  const { scene } = useGLTF(modelConfig.url)

  // Clone the scene to allow multiple instances
  const model = scene.clone()

  // Function to frame the model in the camera view
  const frameModel = (model: THREE.Group) => {
    const box = new THREE.Box3().setFromObject(model)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    
    // Position the model so its bottom is slightly above the podium
    // and centered on x and z axes
    const minY = box.min.y
    const podiumHeight = 0.15
    model.position.set(
      -center.x,
      -minY + podiumHeight,  // Lift model to sit on top of podium
      -center.z
    )
    
    // Calculate the distance needed to fit the model + podium in view
    // Account for the total height including podium
    const totalHeight = size.y + podiumHeight
    const maxDim = Math.max(size.x, totalHeight, size.z)
    const fov = (camera as THREE.PerspectiveCamera).fov * (Math.PI / 180)
    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2))
    
    // Optimal padding - not too close, not too far
    cameraZ *= 1.3
    
    // Position camera to look at the center of the entire composition (model + podium)
    const lookAtY = totalHeight / 2
    camera.position.set(0, lookAtY, cameraZ)
    camera.lookAt(0, lookAtY, 0)
    
    // Update the camera's projection matrix
    camera.updateProjectionMatrix()
  }

  useLayoutEffect(() => {
    if (model && groupRef.current) {
      // Apply a reasonable scale to the model
      model.scale.set(1, 1, 1)
      
      // Store reference to the model
      modelRef.current = model
      
      // Frame the model in the camera view
      frameModel(model)
    }
  }, [model, camera])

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
      
      {/* Podium */}
      <Podium radius={0.6} height={0.15} color="#f5f5f5" />
    </group>
  )
}

export function preloadGarmentModels() {
  Object.values(GARMENT_MODELS).forEach((model) => {
    useGLTF.preload(model.url)
  })
}