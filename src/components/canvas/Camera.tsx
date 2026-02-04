'use client'

/**
 * Camera Component
 *
 * Perspective camera with orbit controls for product visualization.
 * Provides intuitive user navigation with smooth damping and constraints.
 *
 * @module components/canvas/Camera
 *
 * @remarks
 * Camera Coordinate System:
 * - Y-axis: up
 * - Z-axis: forward (towards camera)
 * - Origin: center of scene
 *
 * Control Behavior:
 * - Rotation: Left mouse drag / single touch drag
 * - Zoom: Mouse wheel / pinch gesture
 * - Pan: Disabled (product stays centered)
 *
 * Constraints:
 * - Distance: 3-10 units from target
 * - Vertical: 45° - 120° from top
 * - Horizontal: Unlimited rotation
 *
 * Performance Notes:
 * - Uses drei's built-in damping (handled internally)
 * - No per-frame reconfigurations
 * - OrbitControls uses makeDefault camera automatically
 */

import React, { useRef, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import type * as THREE from 'three'
import {
  CAMERA_DEFAULTS,
  CAMERA_CONSTRAINTS,
  mergeCameraConfig,
  mergeControlsConfig,
} from '@/lib/utils/camera'

// ============================================================================
// Types
// ============================================================================

/**
 * Props for the Camera component.
 */
interface CameraProps {
  /**
   * Field of view in degrees.
   * @default 45
   */
  fov?: number | undefined
  /**
   * Near clipping plane distance.
   * @default 0.1
   */
  near?: number | undefined
  /**
   * Far clipping plane distance.
   * @default 100
   */
  far?: number | undefined
  /**
   * Initial camera position [x, y, z].
   * @default [0, 0, 5]
   */
  position?: readonly [number, number, number] | undefined
  /**
   * Camera look-at target [x, y, z].
   * @default [0, 0, 0]
   */
  target?: readonly [number, number, number] | undefined
  /**
   * Enable rotation around the target.
   * @default true
   */
  enableRotate?: boolean | undefined
  /**
   * Enable zoom (dolly) toward/away from target.
   * @default true
   */
  enableZoom?: boolean | undefined
  /**
   * Enable panning (camera translation).
   * @default false
   */
  enablePan?: boolean | undefined
  /**
   * Enable smooth damping.
   * @default true
   */
  enableDamping?: boolean | undefined
  /**
   * Damping factor (lower = smoother).
   * @default 0.1
   */
  dampingFactor?: number | undefined
  /**
   * Rotation speed multiplier.
   * @default 1.0
   */
  rotateSpeed?: number | undefined
  /**
   * Zoom speed multiplier.
   * @default 1.0
   */
  zoomSpeed?: number | undefined
  /**
   * Minimum distance from target (closest zoom).
   * @default 3
   */
  minDistance?: number | undefined
  /**
   * Maximum distance from target (furthest zoom).
   * @default 10
   */
  maxDistance?: number | undefined
  /**
   * Minimum polar angle in radians (top limit).
   * @default Math.PI / 4
   */
  minPolarAngle?: number | undefined
  /**
   * Maximum polar angle in radians (bottom limit).
   * @default Math.PI / 1.5
   */
  maxPolarAngle?: number | undefined
  /**
   * Make this the default camera.
   * @default true
   */
  makeDefault?: boolean | undefined
  /**
   * Callback when controls change.
   */
  onChange?: (() => void) | undefined
  /**
   * Callback when controls start interaction.
   */
  onStart?: (() => void) | undefined
  /**
   * Callback when controls end interaction.
   */
  onEnd?: (() => void) | undefined
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook to handle camera resize behavior.
 *
 * Updates camera aspect ratio and projection matrix when the
 * viewport size changes. Ensures no visual stretching occurs.
 *
 * @param cameraRef - Reference to the perspective camera
 */
function useCameraResize(
  cameraRef: React.RefObject<THREE.PerspectiveCamera | null>
): void {
  const { size } = useThree()

  useEffect(() => {
    const camera = cameraRef.current
    if (!camera) return

    // Update aspect ratio
    camera.aspect = size.width / size.height
    camera.updateProjectionMatrix()
  }, [cameraRef, size.width, size.height])
}

// ============================================================================
// Components
// ============================================================================

/**
 * Camera component with perspective camera and orbit controls.
 *
 * Provides a complete camera setup for product visualization with:
 * - Configurable perspective camera
 * - Smooth orbit controls with damping
 * - Movement constraints to prevent disorientation
 * - Responsive resize handling
 *
 * @param props - Camera configuration
 * @returns Camera and controls JSX elements
 *
 * @example
 * ```tsx
 * // Basic usage with defaults
 * <Camera />
 *
 * // Custom configuration
 * <Camera
 *   fov={50}
 *   position={[0, 2, 8]}
 *   minDistance={2}
 *   maxDistance={15}
 *   enablePan={true}
 * />
 *
 * // With event callbacks
 * <Camera
 *   onChange={() => console.log('Camera moved')}
 *   onStart={() => console.log('Interaction started')}
 *   onEnd={() => console.log('Interaction ended')}
 * />
 * ```
 */
export function Camera({
  fov,
  near,
  far,
  position,
  target = CAMERA_DEFAULTS.target,
  enableRotate,
  enableZoom,
  enablePan,
  enableDamping,
  dampingFactor,
  rotateSpeed,
  zoomSpeed,
  minDistance,
  maxDistance,
  minPolarAngle,
  maxPolarAngle,
  makeDefault = true,
  onChange,
  onStart,
  onEnd,
}: CameraProps): React.ReactElement {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null)

  // Merge camera configuration with defaults
  const cameraConfig = mergeCameraConfig({
    fov,
    near,
    far,
    position,
  })

  // Merge controls configuration with defaults
  const controlsConfig = mergeControlsConfig({
    enableRotate,
    enableZoom,
    enablePan,
    enableDamping,
    dampingFactor,
    rotateSpeed,
    zoomSpeed,
    minDistance,
    maxDistance,
    minPolarAngle,
    maxPolarAngle,
  })

  // Handle resize
  useCameraResize(cameraRef)

  // Build event handlers object, only including defined handlers
  const eventHandlers: Record<string, () => void> = {}
  if (onChange) eventHandlers.onChange = onChange
  if (onStart) eventHandlers.onStart = onStart
  if (onEnd) eventHandlers.onEnd = onEnd

  return (
    <>
      {/* Perspective Camera */}
      <PerspectiveCamera
        ref={cameraRef}
        makeDefault={makeDefault}
        fov={cameraConfig.fov}
        near={cameraConfig.near}
        far={cameraConfig.far}
        position={[
          cameraConfig.position[0],
          cameraConfig.position[1],
          cameraConfig.position[2],
        ]}
      />

      {/* Orbit Controls - automatically uses makeDefault camera */}
      <OrbitControls
        // Target point
        target={[target[0], target[1], target[2]]}
        // Rotation
        enableRotate={controlsConfig.enableRotate}
        rotateSpeed={controlsConfig.rotateSpeed}
        // Zoom
        enableZoom={controlsConfig.enableZoom}
        zoomSpeed={controlsConfig.zoomSpeed}
        // Pan (disabled for product centering)
        enablePan={controlsConfig.enablePan}
        // Damping
        enableDamping={controlsConfig.enableDamping}
        dampingFactor={controlsConfig.dampingFactor}
        // Distance constraints
        minDistance={controlsConfig.minDistance}
        maxDistance={controlsConfig.maxDistance}
        // Polar angle constraints (vertical limits)
        minPolarAngle={controlsConfig.minPolarAngle}
        maxPolarAngle={controlsConfig.maxPolarAngle}
        // Azimuth constraints (horizontal - unlimited)
        minAzimuthAngle={CAMERA_CONSTRAINTS.minAzimuthAngle}
        maxAzimuthAngle={CAMERA_CONSTRAINTS.maxAzimuthAngle}
        // Make controls default
        makeDefault
        // Event callbacks
        {...eventHandlers}
      />
    </>
  )
}

/**
 * Standalone orbit controls component.
 *
 * Use this when you need orbit controls without creating a new camera.
 * Attaches to the current default camera.
 *
 * @param props - Controls configuration
 * @returns OrbitControls JSX element
 *
 * @example
 * ```tsx
 * // Use with existing camera
 * <Canvas camera={{ position: [0, 0, 5] }}>
 *   <StandaloneControls />
 *   <mesh>...</mesh>
 * </Canvas>
 * ```
 */
export function StandaloneControls({
  target = CAMERA_DEFAULTS.target,
  enableRotate,
  enableZoom,
  enablePan,
  enableDamping,
  dampingFactor,
  rotateSpeed,
  zoomSpeed,
  minDistance,
  maxDistance,
  minPolarAngle,
  maxPolarAngle,
  onChange,
  onStart,
  onEnd,
}: Omit<CameraProps, 'fov' | 'near' | 'far' | 'position' | 'makeDefault'>): React.ReactElement {
  // Merge controls configuration with defaults
  const controlsConfig = mergeControlsConfig({
    enableRotate,
    enableZoom,
    enablePan,
    enableDamping,
    dampingFactor,
    rotateSpeed,
    zoomSpeed,
    minDistance,
    maxDistance,
    minPolarAngle,
    maxPolarAngle,
  })

  // Build event handlers object, only including defined handlers
  const eventHandlers: Record<string, () => void> = {}
  if (onChange) eventHandlers.onChange = onChange
  if (onStart) eventHandlers.onStart = onStart
  if (onEnd) eventHandlers.onEnd = onEnd

  return (
    <OrbitControls
      // Target point
      target={[target[0], target[1], target[2]]}
      // Rotation
      enableRotate={controlsConfig.enableRotate}
      rotateSpeed={controlsConfig.rotateSpeed}
      // Zoom
      enableZoom={controlsConfig.enableZoom}
      zoomSpeed={controlsConfig.zoomSpeed}
      // Pan (disabled for product centering)
      enablePan={controlsConfig.enablePan}
      // Damping
      enableDamping={controlsConfig.enableDamping}
      dampingFactor={controlsConfig.dampingFactor}
      // Distance constraints
      minDistance={controlsConfig.minDistance}
      maxDistance={controlsConfig.maxDistance}
      // Polar angle constraints (vertical limits)
      minPolarAngle={controlsConfig.minPolarAngle}
      maxPolarAngle={controlsConfig.maxPolarAngle}
      // Azimuth constraints (horizontal - unlimited)
      minAzimuthAngle={CAMERA_CONSTRAINTS.minAzimuthAngle}
      maxAzimuthAngle={CAMERA_CONSTRAINTS.maxAzimuthAngle}
      // Make controls default
      makeDefault
      // Event callbacks
      {...eventHandlers}
    />
  )
}
