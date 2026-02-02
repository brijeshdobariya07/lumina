'use client'

/**
 * Debug Component
 *
 * Development-only helpers for visualizing the 3D scene structure.
 * Automatically disabled in production builds.
 *
 * @module components/canvas/Debug
 *
 * @remarks
 * Includes:
 * - AxesHelper: RGB axes indicator (X=red, Y=green, Z=blue)
 * - GridHelper: Ground plane grid for scale reference
 * - Stats: FPS counter (optional)
 *
 * Rules:
 * - Disabled in production (process.env.NODE_ENV)
 * - Does not affect layout or rendering
 * - Can be toggled via props
 *
 * Performance Notes:
 * - Minimal impact when enabled
 * - Zero cost when disabled (returns null)
 */

import React from 'react'
import { Grid, GizmoHelper, GizmoViewport } from '@react-three/drei'

// ============================================================================
// Types
// ============================================================================

interface DebugProps {
  /**
   * Whether to show the axes helper.
   * @default true
   */
  showAxes?: boolean
  /**
   * Whether to show the ground grid.
   * @default true
   */
  showGrid?: boolean
  /**
   * Whether to show the gizmo helper (orientation cube).
   * @default true
   */
  showGizmo?: boolean
  /**
   * Size of the axes helper.
   * @default 2
   */
  axesSize?: number
  /**
   * Size of the grid.
   * @default 10
   */
  gridSize?: number
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Whether debug mode is enabled.
 * Only true in development environment.
 */
const IS_DEV = process.env.NODE_ENV === 'development'

// ============================================================================
// Debug Component
// ============================================================================

/**
 * Development helpers for scene visualization.
 *
 * Renders axes, grid, and orientation gizmo to help with
 * positioning and scale during development.
 *
 * @param props - Debug helper configuration
 * @returns Debug helpers group or null in production
 *
 * @example
 * ```tsx
 * // Show all helpers (dev only)
 * <Debug />
 *
 * // Custom configuration
 * <Debug showGrid={false} axesSize={5} />
 * ```
 */
export function Debug({
  showAxes = true,
  showGrid = true,
  showGizmo = true,
  axesSize = 2,
  gridSize = 10,
}: DebugProps): React.ReactElement | null {
  // Disabled in production
  if (!IS_DEV) {
    return null
  }

  return (
    <group name="debug-helpers">
      {/* Axes Helper - RGB color-coded axes */}
      {showAxes && (
        <axesHelper args={[axesSize]} />
      )}

      {/* Ground Grid - Reference plane at Y=0 */}
      {showGrid && (
        <Grid
          args={[gridSize, gridSize]}
          position={[0, -0.01, 0]} // Slightly below origin to avoid z-fighting
          cellSize={0.5}
          cellThickness={0.5}
          cellColor="#6b7280"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="#374151"
          fadeDistance={20}
          fadeStrength={1}
          infiniteGrid
        />
      )}

      {/* Gizmo Helper - Orientation indicator */}
      {showGizmo && (
        <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
          <GizmoViewport
            axisColors={['#ef4444', '#22c55e', '#3b82f6']}
            labelColor="white"
          />
        </GizmoHelper>
      )}
    </group>
  )
}
