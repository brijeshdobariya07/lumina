'use client'

/**
 * Scene Component
 *
 * Core 3D scene setup using React Three Fiber.
 * Provides the foundational canvas that all 3D components will render within.
 *
 * @module components/canvas/Scene
 *
 * @remarks
 * - All 3D rendering happens inside this component's Canvas
 * - Uses Suspense for async loading of 3D content
 * - Handles WebGL context and renderer configuration
 * - Responsive to viewport changes via R3F's built-in resize handling
 *
 * Performance Notes:
 * - DPR is clamped to [1, 2] to balance quality and performance
 * - antialias enabled for edge quality
 * - powerPreference set to 'high-performance' for better GPU utilization
 */

import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'

// ============================================================================
// Types
// ============================================================================

interface SceneProps {
  /**
   * Optional children to render inside the Canvas.
   * These should be R3F-compatible components (meshes, lights, etc.)
   */
  children?: React.ReactNode
}

// ============================================================================
// Loading Fallback
// ============================================================================

/**
 * Simple loading indicator rendered inside the Canvas during Suspense.
 * Kept minimal to avoid performance impact during loading.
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
// Scene Component
// ============================================================================

/**
 * Main 3D scene component.
 *
 * Renders a configured R3F Canvas with:
 * - Optimized WebGL settings
 * - Responsive DPR handling
 * - Default camera position
 * - Suspense boundary for async content
 *
 * @param props - Scene component props
 * @returns React Three Fiber Canvas with configured renderer
 *
 * @example
 * ```tsx
 * <Scene>
 *   <mesh>
 *     <boxGeometry />
 *     <meshStandardMaterial color="blue" />
 *   </mesh>
 * </Scene>
 * ```
 */
export function Scene({ children }: SceneProps): React.ReactElement {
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
      // Default camera settings
      camera={{
        fov: 45,
        near: 0.1,
        far: 100,
        position: [0, 0, 5],
      }}
      // Use default frameloop for consistent updates
      frameloop="always"
      // Disable automatic event system if not needed initially
      // events={undefined}
    >
      {/* Background color */}
      <color attach="background" args={['#f5f5f5']} />

      {/* Suspense boundary for async 3D content */}
      <Suspense fallback={<SceneLoader />}>
        {children}
      </Suspense>
    </Canvas>
  )
}
