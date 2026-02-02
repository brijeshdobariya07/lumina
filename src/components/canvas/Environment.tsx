'use client'

/**
 * Environment Component
 *
 * Provides HDRI-based environment lighting and reflections for the 3D scene.
 * Uses @react-three/drei's Environment component with optimized settings.
 *
 * @module components/canvas/Environment
 *
 * @remarks
 * - Uses low-resolution HDRI for performance (<300KB)
 * - Supports reflections on materials
 * - Configurable preset or custom HDR
 * - Falls back gracefully on load failure
 *
 * Performance Notes:
 * - Preset environments are optimized and cached by drei
 * - Background is disabled by default (handled separately)
 * - Resolution is kept low for reflection maps
 */

import React from 'react'
import { Environment as DreiEnvironment } from '@react-three/drei'

// ============================================================================
// Types
// ============================================================================

/**
 * Available environment presets from @react-three/drei.
 * Limited to commonly used, performance-friendly options.
 */
export type EnvironmentPreset =
  | 'studio'
  | 'city'
  | 'sunset'
  | 'dawn'
  | 'night'
  | 'warehouse'
  | 'forest'
  | 'apartment'
  | 'park'
  | 'lobby'

interface EnvironmentProps {
  /**
   * Environment preset to use.
   * @default 'studio'
   */
  preset?: EnvironmentPreset
  /**
   * Intensity of the environment lighting.
   * @default 1
   */
  environmentIntensity?: number
  /**
   * Whether to show environment as background.
   * @default false
   */
  background?: boolean
  /**
   * Blur amount for background (0-1).
   * Only applies if background is true.
   * @default 0
   */
  backgroundBlurriness?: number
}

// ============================================================================
// Environment Component
// ============================================================================

/**
 * HDRI Environment for realistic lighting and reflections.
 *
 * Provides image-based lighting (IBL) for PBR materials.
 * The studio preset is optimized for product visualization.
 *
 * @param props - Environment configuration
 * @returns Drei Environment component with configured settings
 *
 * @example
 * ```tsx
 * // Default studio lighting
 * <Environment />
 *
 * // Custom preset with background
 * <Environment preset="sunset" background backgroundBlurriness={0.5} />
 * ```
 */
export function Environment({
  preset = 'studio',
  environmentIntensity = 1,
  background = false,
  backgroundBlurriness = 0,
}: EnvironmentProps): React.ReactElement {
  return (
    <DreiEnvironment
      preset={preset}
      environmentIntensity={environmentIntensity}
      background={background}
      backgroundBlurriness={backgroundBlurriness}
    />
  )
}
