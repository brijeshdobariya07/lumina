'use client'

/**
 * Scene Component
 *
 * Core 3D scene setup using React Three Fiber.
 * Implements the complete scene graph hierarchy for Project Lumina.
 *
 * @module components/canvas/Scene
 *
 * @remarks
 * Scene Hierarchy:
 * ```
 * <Canvas>
 *   <Suspense>
 *     <SceneRoot>
 *       <Camera />
 *       <Environment />
 *       <Lighting />
 *       <WorldGroup>
 *         {children} <!-- Product content -->
 *       </WorldGroup>
 *       <Debug /> (dev only)
 *     </SceneRoot>
 *   </Suspense>
 * </Canvas>
 * ```
 *
 * World Scale:
 * - Base unit: meters
 * - Product size: ~1-2 units
 * - Origin: center of scene
 * - Y-axis: up
 * - Z-axis: forward
 *
 * Performance Notes:
 * - DPR clamped to [1, 2] for performance
 * - Antialias enabled for quality
 * - powerPreference set to 'high-performance'
 */

import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment } from './Environment'
import { Lighting } from './Lighting'
import { Debug } from './Debug'
import { Camera } from './Camera'

// ============================================================================
// Types
// ============================================================================

interface SceneProps {
  /**
   * Content to render inside the world group.
   * These should be R3F-compatible components (meshes, models, etc.)
   */
  children?: React.ReactNode
  /**
   * Whether to enable shadow casting.
   * @default false
   */
  shadows?: boolean
  /**
   * Whether to show debug helpers (dev only).
   * @default true in development
   */
  debug?: boolean
}

// ============================================================================
// Loading Fallback
// ============================================================================

/**
 * Simple loading indicator rendered inside the Canvas during Suspense.
 * Minimal geometry to avoid performance impact during loading.
 */
function SceneLoader(): React.ReactElement {
  return (
    <mesh>
      <boxGeometry args={[0.5, 0.5, 0.5]} />
      <meshBasicMaterial color="#e5e7eb" wireframe />
    </mesh>
  )
}

// ============================================================================
// World Group
// ============================================================================

interface WorldGroupProps {
  children?: React.ReactNode
}

/**
 * World group container for all renderable content.
 *
 * Isolates transforms and provides a consistent coordinate system.
 * All product content should be placed inside this group.
 *
 * @param props - World group props
 * @returns Group element containing world content
 */
function WorldGroup({ children }: WorldGroupProps): React.ReactElement {
  return (
    <group
      name="world"
      position={[0, 0, 0]}
      rotation={[0, 0, 0]}
      scale={[1, 1, 1]}
    >
      {children}
    </group>
  )
}

// ============================================================================
// Scene Root
// ============================================================================

interface SceneRootProps {
  children?: React.ReactNode
  shadows?: boolean
  debug?: boolean
}

/**
 * Root scene container with environment, lighting, and structure.
 *
 * Establishes the complete scene graph hierarchy including:
 * - HDRI environment for reflections
 * - Three-point lighting rig
 * - World group for content
 * - Debug helpers (dev only)
 *
 * @param props - Scene root configuration
 * @returns Complete scene hierarchy
 */
function SceneRoot({
  children,
  shadows = false,
  debug = true,
}: SceneRootProps): React.ReactElement {
  return (
    <group name="scene-root">
      {/* Camera and Controls - perspective camera with orbit controls */}
      <Camera />

      {/* HDRI Environment - provides IBL for reflections */}
      <Environment preset="studio" />

      {/* Lighting Rig - three-point lighting setup */}
      <Lighting shadows={shadows} />

      {/* World Group - isolated transform container for content */}
      <WorldGroup>{children}</WorldGroup>

      {/* Debug Helpers - axes, grid, gizmo (dev only) */}
      {debug && <Debug />}
    </group>
  )
}

// ============================================================================
// Scene Component
// ============================================================================

/**
 * Main 3D scene component.
 *
 * Renders a configured R3F Canvas with the complete scene hierarchy:
 * - Optimized WebGL settings
 * - Responsive DPR handling
 * - Camera with orbit controls
 * - Environment lighting
 * - Three-point light rig
 * - World coordinate system
 * - Debug helpers (dev)
 *
 * @param props - Scene component props
 * @returns React Three Fiber Canvas with full scene setup
 *
 * @example
 * ```tsx
 * // Basic usage - renders with default environment and lighting
 * <Scene>
 *   <ProductModel />
 * </Scene>
 *
 * // With shadows enabled
 * <Scene shadows>
 *   <ProductModel />
 * </Scene>
 *
 * // Without debug helpers
 * <Scene debug={false}>
 *   <ProductModel />
 * </Scene>
 * ```
 */
export function Scene({
  children,
  shadows = false,
  debug = true,
}: SceneProps): React.ReactElement {
  return (
    <Canvas
      // WebGL renderer configuration
      gl={{
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      }}
      // Responsive pixel ratio (clamped for performance)
      dpr={[1, 2]}
      // Shadow support (when enabled)
      shadows={shadows}
      // Use default frameloop for consistent updates
      frameloop="always"
    >
      {/* Background color */}
      <color attach="background" args={['#f5f5f5']} />

      {/* Suspense boundary for async 3D content */}
      <Suspense fallback={<SceneLoader />}>
        <SceneRoot shadows={shadows} debug={debug}>
          {children}
        </SceneRoot>
      </Suspense>
    </Canvas>
  )
}
