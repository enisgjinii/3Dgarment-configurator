'use client';

import React from 'react';

interface PodiumProps {
  // base color for all layers (can be slightly varied per layer)
  color?: string;
  // overall scale multiplier (kept for backward compatibility)
  scale?: number;
  // optional explicit radius for the bottom layer (overrides scale)
  radius?: number;
  // optional explicit total height override (affects per-layer heights)
  height?: number;
}

/**
 * Podium - renders three stacked circular platforms with small torus rings
 * around the rims to simulate rounded/beveled edges (uses react-three-fiber JSX).
 * The visual style aims to match the provided reference image: three stacked
 * discs with soft bevels, subtle metallic highlights and low roughness.
 */
export function Podium({ color = '#f5f5f5', scale = 1, radius, height }: PodiumProps) {
  // Default bottom radius we designed the layers around
  const defaultBottomRadius = 1.8;
  const effectiveScale = radius ? radius / defaultBottomRadius : scale;

  // If an explicit total height is provided, distribute it proportionally across layers.
  const defaultHeights = [0.14, 0.12, 0.1];
  const totalDefaultHeight = defaultHeights.reduce((s, v) => s + v, 0);
  const heightScale = typeof height === 'number' ? height / totalDefaultHeight : 1;

  // layer definitions from bottom -> top (scaled for radius/height overrides)
  const layers = [
    {
      radius: 1.8 * effectiveScale,
      height: 0.14 * effectiveScale * heightScale,
      color: '#ededed',
      bevel: 0.035 * effectiveScale * heightScale,
    },
    {
      radius: 1.25 * effectiveScale,
      height: 0.12 * effectiveScale * heightScale,
      color: '#f2f2f2',
      bevel: 0.028 * effectiveScale * heightScale,
    },
    {
      radius: 0.82 * effectiveScale,
      height: 0.1 * effectiveScale * heightScale,
      color: '#f6f6f6',
      bevel: 0.022 * effectiveScale * heightScale,
    },
  ];

  // stack layers so the bottom sits at y = 0
  let currentBase = 0; // y position for the bottom of the next layer

  return (
    <group position={[0, 0, 0]}>
      {layers.map((layer, idx) => {
        const centerY = currentBase + layer.height / 2;
        // advance base for next layer (layers are flush stacked)
        currentBase = currentBase + layer.height;

        // torus parameters to fake rounded rim
        const torusRadius = layer.radius - 0.0;
        const torusTube = layer.bevel;

        return (
          <group key={idx} position={[0, centerY, 0]}>
            {/* main cylinder */}
            <mesh receiveShadow castShadow>
              <cylinderGeometry args={[layer.radius, layer.radius, layer.height, 128]} />
              <meshStandardMaterial
                color={layer.color || color}
                metalness={0.18}
                roughness={0.38}
              />
            </mesh>

            {/* top little lip to catch light - thin disc */}
            <mesh position={[0, layer.height / 2 - 0.001, 0]} receiveShadow>
              <cylinderGeometry
                args={[
                  layer.radius - 0.02 * scale,
                  layer.radius - 0.02 * scale,
                  0.012 * scale,
                  128,
                ]}
              />
              <meshStandardMaterial
                color="#ffffff"
                metalness={0.25}
                roughness={0.28}
                transparent
                opacity={0.06}
              />
            </mesh>

            {/* torus at top rim to simulate rounded edge */}
            <mesh
              position={[0, layer.height / 2 - layer.bevel / 2, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              receiveShadow
            >
              <torusGeometry args={[torusRadius - layer.bevel / 2, torusTube, 64, 128]} />
              <meshStandardMaterial
                color={layer.color || color}
                metalness={0.12}
                roughness={0.35}
              />
            </mesh>

            {/* torus at bottom rim */}
            <mesh
              position={[0, -layer.height / 2 + layer.bevel / 2, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              receiveShadow
            >
              <torusGeometry args={[torusRadius - layer.bevel / 2, torusTube, 64, 128]} />
              <meshStandardMaterial
                color={layer.color || color}
                metalness={0.12}
                roughness={0.35}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
