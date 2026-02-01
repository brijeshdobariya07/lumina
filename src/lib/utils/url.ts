/**
 * URL Utilities
 *
 * Parsing, encoding, and validation utilities for URL state synchronization.
 *
 * @module lib/utils/url
 */

import { MATERIAL_TYPES, DEFAULT_CONFIG } from '@/types/config'
import type { MaterialType, ProductConfig, PartialProductConfig } from '@/types/config'

// ============================================================================
// Color Encoding
// ============================================================================

/**
 * Encodes a hex color for URL (removes # prefix).
 *
 * @param color - Hex color string (e.g., '#3B82F6')
 * @returns URL-safe color string (e.g., '3B82F6')
 *
 * @example
 * encodeColor('#3B82F6') // '3B82F6'
 * encodeColor('3B82F6')  // '3B82F6'
 */
export function encodeColor(color: string): string {
  return color.replace(/^#/, '').toUpperCase()
}

/**
 * Decodes a URL color to hex format.
 *
 * @param value - URL color value (e.g., '3B82F6')
 * @returns Hex color string (e.g., '#3B82F6') or null if invalid
 *
 * @example
 * decodeColor('3B82F6') // '#3B82F6'
 * decodeColor('invalid') // null
 */
export function decodeColor(value: string | null): string | null {
  if (!value) return null

  // Validate hex format (6 characters, valid hex)
  const cleaned = value.replace(/^#/, '').toUpperCase()
  if (!/^[0-9A-F]{6}$/.test(cleaned)) {
    return null
  }

  return `#${cleaned}`
}

// ============================================================================
// Material Encoding
// ============================================================================

/**
 * Validates and returns a material type.
 *
 * @param value - Material string to validate
 * @returns Valid MaterialType or null if invalid
 */
export function decodeMaterial(value: string | null): MaterialType | null {
  if (!value) return null

  const lower = value.toLowerCase()
  if (MATERIAL_TYPES.includes(lower as MaterialType)) {
    return lower as MaterialType
  }

  return null
}

// ============================================================================
// Number Encoding
// ============================================================================

/**
 * Encodes a number for URL with precision.
 *
 * @param value - Number to encode
 * @param precision - Decimal places (default: 2)
 * @returns String representation
 */
export function encodeNumber(value: number, precision = 2): string {
  return value.toFixed(precision)
}

/**
 * Decodes a number from URL with range validation.
 *
 * @param value - String value to decode
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns Parsed number or null if invalid
 */
export function decodeNumber(
  value: string | null,
  min: number,
  max: number
): number | null {
  if (!value) return null

  const parsed = parseFloat(value)
  if (isNaN(parsed)) return null
  if (parsed < min || parsed > max) return null

  // Round to 2 decimal places to avoid floating point issues
  return Math.round(parsed * 100) / 100
}

// ============================================================================
// Options Encoding
// ============================================================================

/**
 * Encodes options map for URL.
 *
 * Format: key1:on,key2:off,key3:on
 *
 * @param options - Options record
 * @returns URL-safe encoded string or null if empty
 *
 * @example
 * encodeOptions({ led: true, wifi: false }) // 'led:on,wifi:off'
 * encodeOptions({}) // null
 */
export function encodeOptions(options: Record<string, boolean>): string | null {
  const entries = Object.entries(options)
  if (entries.length === 0) return null

  return entries
    .map(([key, value]) => `${encodeURIComponent(key)}:${value ? 'on' : 'off'}`)
    .join(',')
}

/**
 * Decodes options from URL.
 *
 * @param value - Encoded options string
 * @returns Options record or empty object if invalid
 *
 * @example
 * decodeOptions('led:on,wifi:off') // { led: true, wifi: false }
 * decodeOptions(null) // {}
 */
export function decodeOptions(value: string | null): Record<string, boolean> {
  if (!value) return {}

  const result: Record<string, boolean> = {}

  try {
    const pairs = value.split(',')
    for (const pair of pairs) {
      const [key, val] = pair.split(':')
      if (key && val) {
        const decodedKey = decodeURIComponent(key.trim())
        result[decodedKey] = val.trim().toLowerCase() === 'on'
      }
    }
  } catch {
    // Return empty on parse error
    return {}
  }

  return result
}

// ============================================================================
// Config Encoding
// ============================================================================

/**
 * URL parameter keys for configuration.
 */
export const URL_PARAM_KEYS = {
  color: 'color',
  material: 'material',
  roughness: 'roughness',
  metalness: 'metalness',
  variant: 'variant',
  options: 'options',
  // View params (future-proofed)
  view: 'view',
  zoom: 'zoom',
  // Reserved
  share: 'share',
} as const

/**
 * Encodes a ProductConfig to URL search params.
 *
 * Only includes values that differ from defaults to keep URLs clean.
 *
 * @param config - Configuration to encode
 * @returns URLSearchParams object
 */
export function encodeConfigToParams(config: ProductConfig): URLSearchParams {
  const params = new URLSearchParams()

  // Only include non-default values
  if (config.color !== DEFAULT_CONFIG.color) {
    params.set(URL_PARAM_KEYS.color, encodeColor(config.color))
  }

  if (config.material !== DEFAULT_CONFIG.material) {
    params.set(URL_PARAM_KEYS.material, config.material)
  }

  if (config.roughness !== DEFAULT_CONFIG.roughness) {
    params.set(URL_PARAM_KEYS.roughness, encodeNumber(config.roughness))
  }

  if (config.metalness !== DEFAULT_CONFIG.metalness) {
    params.set(URL_PARAM_KEYS.metalness, encodeNumber(config.metalness))
  }

  if (config.variant !== DEFAULT_CONFIG.variant) {
    params.set(URL_PARAM_KEYS.variant, config.variant)
  }

  const encodedOptions = encodeOptions(config.options)
  if (encodedOptions) {
    params.set(URL_PARAM_KEYS.options, encodedOptions)
  }

  return params
}

/**
 * Decodes URL search params to a partial ProductConfig.
 *
 * Invalid values are omitted (falling back to defaults).
 *
 * @param params - URLSearchParams to decode
 * @returns Partial configuration with valid values
 */
export function decodeParamsToConfig(params: URLSearchParams): PartialProductConfig {
  const result: PartialProductConfig = {}

  // Color
  const color = decodeColor(params.get(URL_PARAM_KEYS.color))
  if (color) result.color = color

  // Material
  const material = decodeMaterial(params.get(URL_PARAM_KEYS.material))
  if (material) result.material = material

  // Roughness (0-1)
  const roughness = decodeNumber(params.get(URL_PARAM_KEYS.roughness), 0, 1)
  if (roughness !== null) result.roughness = roughness

  // Metalness (0-1)
  const metalness = decodeNumber(params.get(URL_PARAM_KEYS.metalness), 0, 1)
  if (metalness !== null) result.metalness = metalness

  // Variant
  const variant = params.get(URL_PARAM_KEYS.variant)
  if (variant) result.variant = variant

  // Options
  const options = decodeOptions(params.get(URL_PARAM_KEYS.options))
  if (Object.keys(options).length > 0) result.options = options

  return result
}

/**
 * Generates a shareable URL for a configuration.
 *
 * @param config - Configuration to share
 * @param baseUrl - Base URL (defaults to current origin)
 * @returns Full shareable URL
 */
export function generateShareableUrl(
  config: ProductConfig,
  baseUrl?: string
): string {
  const base = baseUrl ?? (typeof window !== 'undefined' ? window.location.origin : '')
  const params = encodeConfigToParams(config)
  const queryString = params.toString()

  return queryString ? `${base}?${queryString}` : base
}

/**
 * Checks if a config differs from defaults (worth syncing to URL).
 *
 * @param config - Configuration to check
 * @returns True if config has non-default values
 */
export function hasNonDefaultValues(config: ProductConfig): boolean {
  return (
    config.color !== DEFAULT_CONFIG.color ||
    config.material !== DEFAULT_CONFIG.material ||
    config.roughness !== DEFAULT_CONFIG.roughness ||
    config.metalness !== DEFAULT_CONFIG.metalness ||
    config.variant !== DEFAULT_CONFIG.variant ||
    Object.keys(config.options).length > 0
  )
}
