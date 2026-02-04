/**
 * Camera Utility Functions
 *
 * Pure utility functions for camera configuration and calculations.
 * Provides constants and helpers for the camera system.
 *
 * @module lib/utils/camera
 *
 * @remarks
 * Camera Coordinate System:
 * - Y-axis: up
 * - Z-axis: forward (towards camera)
 * - Origin: center of scene
 *
 * Performance Notes:
 * - All functions are pure and deterministic
 * - No allocations in hot paths
 * - Constants are frozen objects
 */

// ============================================================================
// Constants
// ============================================================================

/**
 * Default camera configuration.
 * These values are optimized for product visualization.
 */
export const CAMERA_DEFAULTS = Object.freeze({
  /**
   * Field of view in degrees.
   * 45 provides a natural perspective without distortion.
   */
  fov: 45,

  /**
   * Near clipping plane distance.
   * 0.1 allows close inspection without z-fighting.
   */
  near: 0.1,

  /**
   * Far clipping plane distance.
   * 100 is sufficient for product-scale scenes.
   */
  far: 100,

  /**
   * Initial camera position [x, y, z].
   * [0, 0, 5] places camera directly in front of centered product.
   */
  position: [0, 0, 5] as const,

  /**
   * Camera look-at target.
   * [0, 0, 0] centers focus on scene origin.
   */
  target: [0, 0, 0] as const,
})

/**
 * Orbit controls configuration.
 * These values provide smooth, intuitive navigation.
 */
export const CONTROLS_DEFAULTS = Object.freeze({
  /**
   * Allow rotation around the target.
   */
  enableRotate: true,

  /**
   * Allow zooming (dolly) toward/away from target.
   */
  enableZoom: true,

  /**
   * Disable panning to keep product centered.
   */
  enablePan: false,

  /**
   * Enable smooth damping for natural feel.
   */
  enableDamping: true,

  /**
   * Damping factor (lower = smoother, higher = more responsive).
   * 0.1 provides good balance.
   */
  dampingFactor: 0.1,

  /**
   * Rotation speed multiplier.
   * 1.0 is default, slightly lower for more control.
   */
  rotateSpeed: 1.0,

  /**
   * Zoom speed multiplier.
   * 1.0 is default, slightly lower for more control.
   */
  zoomSpeed: 1.0,
})

/**
 * Camera movement constraints.
 * These prevent disorientation and maintain good framing.
 */
export const CAMERA_CONSTRAINTS = Object.freeze({
  /**
   * Minimum distance from target (closest zoom).
   * 3 units prevents clipping into the product.
   */
  minDistance: 3,

  /**
   * Maximum distance from target (furthest zoom).
   * 10 units keeps product visible.
   */
  maxDistance: 10,

  /**
   * Minimum polar angle in radians (top limit).
   * PI/4 (45 degrees) prevents looking straight down.
   */
  minPolarAngle: Math.PI / 4,

  /**
   * Maximum polar angle in radians (bottom limit).
   * PI/1.5 (120 degrees) prevents looking from below.
   */
  maxPolarAngle: Math.PI / 1.5,

  /**
   * Minimum azimuth angle in radians.
   * -Infinity allows full horizontal rotation.
   */
  minAzimuthAngle: -Infinity,

  /**
   * Maximum azimuth angle in radians.
   * Infinity allows full horizontal rotation.
   */
  maxAzimuthAngle: Infinity,
})

// ============================================================================
// Types
// ============================================================================

/**
 * Camera state for potential future persistence/sync.
 */
export interface CameraState {
  position: readonly [number, number, number]
  target: readonly [number, number, number]
  zoom: number
}

/**
 * Camera configuration options.
 */
export interface CameraConfig {
  fov?: number | undefined
  near?: number | undefined
  far?: number | undefined
  position?: readonly [number, number, number] | undefined
}

/**
 * Controls configuration options.
 */
export interface ControlsConfig {
  enableRotate?: boolean | undefined
  enableZoom?: boolean | undefined
  enablePan?: boolean | undefined
  enableDamping?: boolean | undefined
  dampingFactor?: number | undefined
  rotateSpeed?: number | undefined
  zoomSpeed?: number | undefined
  minDistance?: number | undefined
  maxDistance?: number | undefined
  minPolarAngle?: number | undefined
  maxPolarAngle?: number | undefined
}

/**
 * Resolved camera configuration (no undefined values).
 */
export interface ResolvedCameraConfig {
  fov: number
  near: number
  far: number
  position: readonly [number, number, number]
}

/**
 * Resolved controls configuration (no undefined values).
 */
export interface ResolvedControlsConfig {
  enableRotate: boolean
  enableZoom: boolean
  enablePan: boolean
  enableDamping: boolean
  dampingFactor: number
  rotateSpeed: number
  zoomSpeed: number
  minDistance: number
  maxDistance: number
  minPolarAngle: number
  maxPolarAngle: number
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Clamps a value between min and max.
 *
 * @param value - Value to clamp
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Calculates the distance between two 3D points.
 *
 * @param a - First point [x, y, z]
 * @param b - Second point [x, y, z]
 * @returns Distance between points
 */
export function distance3D(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  const dz = a[2] - b[2]
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

/**
 * Creates a default camera state.
 *
 * @returns Initial camera state
 */
export function createDefaultCameraState(): CameraState {
  return {
    position: CAMERA_DEFAULTS.position,
    target: CAMERA_DEFAULTS.target,
    zoom: 1,
  }
}

/**
 * Validates camera position is within constraints.
 *
 * @param position - Camera position to validate
 * @param target - Look-at target
 * @returns True if position is valid
 */
export function isValidCameraPosition(
  position: readonly [number, number, number],
  target: readonly [number, number, number] = CAMERA_DEFAULTS.target
): boolean {
  const dist = distance3D(position, target)
  return (
    dist >= CAMERA_CONSTRAINTS.minDistance &&
    dist <= CAMERA_CONSTRAINTS.maxDistance
  )
}

/**
 * Merges camera config with defaults.
 *
 * @param config - Partial camera configuration
 * @returns Complete camera configuration
 */
export function mergeCameraConfig(config: CameraConfig = {}): ResolvedCameraConfig {
  return {
    fov: config.fov ?? CAMERA_DEFAULTS.fov,
    near: config.near ?? CAMERA_DEFAULTS.near,
    far: config.far ?? CAMERA_DEFAULTS.far,
    position: config.position ?? CAMERA_DEFAULTS.position,
  }
}

/**
 * Merges controls config with defaults.
 *
 * @param config - Partial controls configuration
 * @returns Complete controls configuration
 */
export function mergeControlsConfig(config: ControlsConfig = {}): ResolvedControlsConfig {
  return {
    enableRotate: config.enableRotate ?? CONTROLS_DEFAULTS.enableRotate,
    enableZoom: config.enableZoom ?? CONTROLS_DEFAULTS.enableZoom,
    enablePan: config.enablePan ?? CONTROLS_DEFAULTS.enablePan,
    enableDamping: config.enableDamping ?? CONTROLS_DEFAULTS.enableDamping,
    dampingFactor: config.dampingFactor ?? CONTROLS_DEFAULTS.dampingFactor,
    rotateSpeed: config.rotateSpeed ?? CONTROLS_DEFAULTS.rotateSpeed,
    zoomSpeed: config.zoomSpeed ?? CONTROLS_DEFAULTS.zoomSpeed,
    minDistance: config.minDistance ?? CAMERA_CONSTRAINTS.minDistance,
    maxDistance: config.maxDistance ?? CAMERA_CONSTRAINTS.maxDistance,
    minPolarAngle: config.minPolarAngle ?? CAMERA_CONSTRAINTS.minPolarAngle,
    maxPolarAngle: config.maxPolarAngle ?? CAMERA_CONSTRAINTS.maxPolarAngle,
  }
}
