'use client'

/**
 * Lighting Component
 *
 * Provides a physically-based lighting rig for the 3D scene.
 * Implements a three-point lighting setup optimized for product visualization.
 *
 * @module components/canvas/Lighting
 *
 * @remarks
 * Lighting Hierarchy:
 * - Key light: Main directional light from front-right-top
 * - Fill light: Soft ambient + hemisphere for shadow filling
 * - Rim light: Back light for edge definition
 *
 * All lights use physically plausible intensities.
 * Shadows are optional and can be toggled for performance.
 *
 * Performance Notes:
 * - Minimal light count (3-4 lights total)
 * - Shadows disabled by default
 * - No real-time shadow maps unless explicitly enabled
 */

import React from 'react'

// ============================================================================
// Types
// ============================================================================

interface LightingProps {
  /**
   * Whether to enable shadow casting.
   * Impacts performance when enabled.
   * @default false
   */
  shadows?: boolean
  /**
   * Global intensity multiplier for all lights.
   * @default 1
   */
  intensity?: number
}

// ============================================================================
// Lighting Component
// ============================================================================

/**
 * Three-point lighting rig for product visualization.
 *
 * Provides balanced, physically-based lighting suitable for
 * showcasing 3D products with proper depth and dimensionality.
 *
 * Light Setup:
 * - Key light: Directional from upper-right-front (1.5 intensity)
 * - Fill light: Ambient + Hemisphere for soft shadows (0.4 intensity)
 * - Rim light: Directional from back-left for edge definition (0.8 intensity)
 *
 * @param props - Lighting configuration
 * @returns Group containing all scene lights
 *
 * @example
 * ```tsx
 * // Default lighting
 * <Lighting />
 *
 * // With shadows enabled
 * <Lighting shadows intensity={1.2} />
 * ```
 */
export function Lighting({
  shadows = false,
  intensity = 1,
}: LightingProps): React.ReactElement {
  return (
    <group name="lighting">
      {/*
        Key Light - Main illumination
        Positioned upper-right-front for classic product lighting
        Provides primary shadows and highlights
      */}
      <directionalLight
        name="key-light"
        position={[5, 5, 5]}
        intensity={1.5 * intensity}
        color="#ffffff"
        castShadow={shadows}
        shadow-mapSize-width={shadows ? 1024 : 512}
        shadow-mapSize-height={shadows ? 1024 : 512}
        shadow-camera-near={0.1}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0001}
      />

      {/*
        Fill Light - Ambient base
        Provides minimum illumination to prevent pure black shadows
      */}
      <ambientLight
        name="fill-ambient"
        intensity={0.4 * intensity}
        color="#ffffff"
      />

      {/*
        Hemisphere Light - Sky/Ground gradient
        Adds subtle color variation between top and bottom
        Simulates natural outdoor ambient lighting
      */}
      <hemisphereLight
        name="fill-hemisphere"
        intensity={0.3 * intensity}
        color="#87ceeb" // Sky blue
        groundColor="#8b4513" // Saddle brown (warm ground)
      />

      {/*
        Rim Light - Edge definition
        Positioned back-left-top to create edge highlights
        Helps separate subject from background
      */}
      <directionalLight
        name="rim-light"
        position={[-5, 3, -5]}
        intensity={0.8 * intensity}
        color="#ffffff"
        castShadow={false} // Rim light doesn't need shadows
      />
    </group>
  )
}
