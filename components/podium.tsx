"use client"

import { useRef } from "react"
import * as THREE from "three"

interface PodiumProps {
  radius?: number
  height?: number
  color?: string
}

export function Podium({ radius = 1.2, height = 0.15, color = "#f5f5f5" }: PodiumProps) {
  return (
    <group position={[0, -height / 2, 0]}>
      {/* Main podium cylinder */}
      <mesh position={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius, height, 64]} />
        <meshStandardMaterial 
          color={color} 
          metalness={0.1}
          roughness={0.4}
        />
      </mesh>
      
      {/* Top rim for a polished look */}
      <mesh position={[0, height / 2 + 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[radius + 0.02, radius, 0.02, 64]} />
        <meshStandardMaterial 
          color="#e0e0e0" 
          metalness={0.3}
          roughness={0.3}
        />
      </mesh>
      
      {/* Subtle base shadow ring */}
      <mesh position={[0, -height / 2 - 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.95, radius * 1.05, 64]} />
        <meshBasicMaterial 
          color="#000000" 
          transparent 
          opacity={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}
