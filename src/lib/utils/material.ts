/**
 * Material Utility Functions
 *
 * Pure utility functions for material configuration and mapping.
 * Provides presets, validation, and transition helpers.
 *
 * @module lib/utils/material
 *
 * @remarks
 * Material Types:
 * - plastic: Low metalness, medium roughness, standard reflections
 * - metal: High metalness, low roughness, strong reflections
 * - wood: No metalness, high roughness, minimal reflections
 * - fabric: No metalness, very high roughness, no reflections
 * - glass: Low metalness, very low roughness, strong reflections
 * - ceramic: No metalness, low-medium roughness, moderate reflections
 *
 * Performance Notes:
 * - All functions are pure and deterministic
 * - No allocations in hot paths
 * - Presets are frozen objects
 */

import type { MaterialType } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * PBR material properties for MeshStandardMaterial.
 */
export interface MaterialProperties {
  /**
   * Base color as hex string.
   */
  color: string
  /**
   * Surface roughness (0 = smooth/glossy, 1 = rough/matte).
   */
  roughness: number
  /**
   * Metallic appearance (0 = non-metallic, 1 = fully metallic).
   */
  metalness: number
  /**
   * Environment map reflection intensity.
   */
  envMapIntensity: number
}

/**
 * Material preset defining default PBR values.
 */
export interface MaterialPreset {
  /**
   * Display name for the material.
   */
  name: string
  /**
   * Default roughness for this material type.
   */
  roughness: number
  /**
   * Default metalness for this material type.
   */
  metalness: number
  /**
   * Default environment map intensity.
   */
  envMapIntensity: number
  /**
   * Brief description of visual intent.
   */
  description: string
}

// ============================================================================
// Material Presets
// ============================================================================

/**
 * Material presets defining default PBR values per material type.
 *
 * Visual Intent:
 * - plastic: Everyday consumer product look, slightly glossy
 * - metal: Industrial, premium metallic finish
 * - wood: Natural, organic material with matte surface
 * - fabric: Soft, light-absorbing textile appearance
 * - glass: Transparent/translucent with sharp reflections
 * - ceramic: Smooth, porcelain-like finish
 */
export const MATERIAL_PRESETS: Record<MaterialType, MaterialPreset> = Object.freeze({
  plastic: Object.freeze({
    name: 'Plastic',
    roughness: 0.4,
    metalness: 0,
    envMapIntensity: 0.8,
    description: 'Standard plastic with slight gloss',
  }),
  metal: Object.freeze({
    name: 'Metal',
    roughness: 0.2,
    metalness: 1,
    envMapIntensity: 1.5,
    description: 'Polished metallic surface with strong reflections',
  }),
  wood: Object.freeze({
    name: 'Wood',
    roughness: 0.8,
    metalness: 0,
    envMapIntensity: 0.3,
    description: 'Natural wood grain with matte finish',
  }),
  fabric: Object.freeze({
    name: 'Fabric',
    roughness: 0.95,
    metalness: 0,
    envMapIntensity: 0.1,
    description: 'Soft textile with light-absorbing properties',
  }),
  glass: Object.freeze({
    name: 'Glass',
    roughness: 0.05,
    metalness: 0,
    envMapIntensity: 1.2,
    description: 'Smooth glass with sharp reflections',
  }),
  ceramic: Object.freeze({
    name: 'Ceramic',
    roughness: 0.3,
    metalness: 0,
    envMapIntensity: 0.6,
    description: 'Glazed ceramic with subtle sheen',
  }),
})

/**
 * Default material type when none specified.
 */
export const DEFAULT_MATERIAL_TYPE: MaterialType = 'plastic'

/**
 * Default color when none specified.
 */
export const DEFAULT_COLOR = '#3B82F6'

// ============================================================================
// Validation & Clamping
// ============================================================================

/**
 * Clamps a value to a valid range.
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
 * Validates and normalizes roughness value.
 *
 * @param value - Roughness value (0-1)
 * @returns Clamped roughness value
 */
export function normalizeRoughness(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return MATERIAL_PRESETS[DEFAULT_MATERIAL_TYPE].roughness
  }
  return clamp(value, 0, 1)
}

/**
 * Validates and normalizes metalness value.
 *
 * @param value - Metalness value (0-1)
 * @returns Clamped metalness value
 */
export function normalizeMetalness(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return MATERIAL_PRESETS[DEFAULT_MATERIAL_TYPE].metalness
  }
  return clamp(value, 0, 1)
}

/**
 * Validates a hex color string.
 *
 * @param color - Color string to validate
 * @returns True if valid hex color
 */
export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color)
}

/**
 * Normalizes a color value to valid hex format.
 *
 * @param color - Color value to normalize
 * @returns Valid hex color string
 */
export function normalizeColor(color: string | undefined): string {
  if (!color || !isValidHexColor(color)) {
    return DEFAULT_COLOR
  }
  return color.toUpperCase()
}

// ============================================================================
// Material Mapping
// ============================================================================

/**
 * Gets the material preset for a given material type.
 *
 * @param type - Material type
 * @returns Material preset with default values
 */
export function getPreset(type: MaterialType | undefined): MaterialPreset {
  if (!type || !(type in MATERIAL_PRESETS)) {
    return MATERIAL_PRESETS[DEFAULT_MATERIAL_TYPE]
  }
  return MATERIAL_PRESETS[type]
}

/**
 * Configuration input for material mapping.
 */
export interface MaterialConfig {
  color?: string | undefined
  material?: MaterialType | undefined
  roughness?: number | undefined
  metalness?: number | undefined
}

/**
 * Maps configuration state to material properties.
 *
 * This is the primary function for converting ProductConfig
 * values into renderable material properties.
 *
 * Rules:
 * - Config values override preset defaults
 * - Invalid values fall back to preset
 * - Result is always valid and renderable
 *
 * @param config - Configuration values
 * @returns Complete material properties
 *
 * @example
 * ```ts
 * const props = mapConfigToMaterial({
 *   color: '#FF0000',
 *   material: 'metal',
 *   roughness: 0.3,
 *   metalness: 0.9,
 * })
 * // { color: '#FF0000', roughness: 0.3, metalness: 0.9, envMapIntensity: 1.5 }
 * ```
 */
export function mapConfigToMaterial(config: MaterialConfig): MaterialProperties {
  const preset = getPreset(config.material)

  return {
    color: normalizeColor(config.color),
    roughness: config.roughness !== undefined
      ? normalizeRoughness(config.roughness)
      : preset.roughness,
    metalness: config.metalness !== undefined
      ? normalizeMetalness(config.metalness)
      : preset.metalness,
    envMapIntensity: preset.envMapIntensity,
  }
}

// ============================================================================
// Transition Helpers
// ============================================================================

/**
 * Smoothing factor for exponential interpolation.
 * Higher values = faster transitions.
 */
export const SMOOTHING_FACTOR = 5

/**
 * Minimum delta for considering values equal.
 * Prevents infinite micro-updates.
 */
export const EPSILON = 0.001

/**
 * Calculates exponential smoothing factor for frame-rate independent lerp.
 *
 * @param delta - Frame delta time in seconds
 * @param factor - Smoothing factor (default: SMOOTHING_FACTOR)
 * @returns Interpolation alpha value
 */
export function getSmoothingAlpha(delta: number, factor = SMOOTHING_FACTOR): number {
  return 1 - Math.exp(-factor * delta)
}

/**
 * Linearly interpolates between two values.
 *
 * @param start - Start value
 * @param end - End value
 * @param alpha - Interpolation factor (0-1)
 * @returns Interpolated value
 */
export function lerp(start: number, end: number, alpha: number): number {
  return start + (end - start) * alpha
}

/**
 * Checks if two values are approximately equal.
 *
 * @param a - First value
 * @param b - Second value
 * @param epsilon - Comparison threshold
 * @returns True if values are within epsilon
 */
export function approximately(a: number, b: number, epsilon = EPSILON): boolean {
  return Math.abs(a - b) < epsilon
}
