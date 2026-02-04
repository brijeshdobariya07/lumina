/**
 * Configuration Zod Schemas
 *
 * Runtime validation schemas for product configuration data.
 * Aligned with Phase 2.1 type definitions in types/config.ts.
 *
 * @module lib/schemas/config
 *
 * @remarks
 * Schema Design Principles:
 * - Schema-first validation
 * - Strict type safety
 * - Clear error messages
 * - .describe() metadata for AI
 *
 * Security Notes:
 * - All external data must be validated
 * - No implicit coercion
 * - Unknown keys are rejected
 *
 * @example
 * // Validate full configuration
 * const result = ConfigSchema.safeParse(data);
 * if (result.success) {
 *   const config = result.data;
 * }
 *
 * // Validate partial update
 * const partial = PartialConfigSchema.parse(aiOutput);
 */

import { z } from 'zod'
import {
  HexColorSchema,
  UnitIntervalSchema,
  SafeIdentifierSchema,
  INPUT_LIMITS,
  formatValidationErrors,
  getFirstErrorMessage,
} from './common'
import type { MaterialType, ProductConfig, PartialProductConfig } from '@/types/config'
import { MATERIAL_TYPES, DEFAULT_CONFIG } from '@/types/config'

// ============================================================================
// Material Type Schema
// ============================================================================

/**
 * Material type schema.
 *
 * Validates that the value is one of the supported material types.
 * Aligned with MaterialType from types/config.ts.
 *
 * @example
 * MaterialTypeSchema.parse('metal') // 'metal'
 * MaterialTypeSchema.parse('invalid') // throws ZodError
 */
export const MaterialTypeSchema = z.enum(
  MATERIAL_TYPES as unknown as [MaterialType, ...MaterialType[]],
  {
    error: `Material must be one of: ${MATERIAL_TYPES.join(', ')}`,
  }
).describe('Surface material type (plastic, metal, wood, fabric, glass, ceramic)')

// ============================================================================
// Options Schema
// ============================================================================

/**
 * Option key schema.
 *
 * Validates individual option keys in the options record.
 */
const OptionKeySchema = z
  .string()
  .min(1, 'Option key cannot be empty')
  .max(INPUT_LIMITS.OPTION_KEY, `Option key too long (max ${INPUT_LIMITS.OPTION_KEY} chars)`)
  .regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, 'Option key must start with a letter and contain only letters, numbers, and underscores')

/**
 * Options record schema.
 *
 * Validates the options object with constraints on key count and format.
 *
 * @example
 * OptionsSchema.parse({ engraving: true, giftWrap: false })
 */
export const OptionsSchema = z
  .record(OptionKeySchema, z.boolean())
  .refine(
    (obj) => Object.keys(obj).length <= INPUT_LIMITS.MAX_OPTIONS,
    `Too many options (max ${INPUT_LIMITS.MAX_OPTIONS})`
  )
  .describe('Feature toggles as key-value pairs')

// ============================================================================
// Configuration Schema
// ============================================================================

/**
 * Full product configuration schema.
 *
 * Validates complete product configuration matching ProductConfig interface.
 * All fields are required.
 *
 * @remarks
 * - color: Normalized to uppercase 6-digit hex
 * - material: One of supported material types
 * - roughness: Number 0-1 (glossy to matte)
 * - metalness: Number 0-1 (non-metallic to fully metallic)
 * - variant: Product variant identifier
 * - options: Feature toggle map
 *
 * @example
 * const config = ConfigSchema.parse({
 *   color: '#ff0000',
 *   material: 'metal',
 *   roughness: 0.2,
 *   metalness: 1,
 *   variant: 'default',
 *   options: {}
 * });
 */
export const ConfigSchema = z.object({
  color: HexColorSchema
    .describe('Product color as hex value (e.g., #FF5733)'),

  material: MaterialTypeSchema,

  roughness: UnitIntervalSchema
    .describe('Surface roughness from 0 (smooth/glossy) to 1 (rough/matte)'),

  metalness: UnitIntervalSchema
    .describe('Metallic appearance from 0 (non-metallic) to 1 (fully metallic)'),

  variant: z
    .string()
    .trim()
    .min(1, 'Variant cannot be empty')
    .max(INPUT_LIMITS.VARIANT, `Variant too long (max ${INPUT_LIMITS.VARIANT} chars)`)
    .describe('Product variant identifier'),

  options: OptionsSchema,
}).strict().describe('Complete product configuration')

// ============================================================================
// Partial Configuration Schema
// ============================================================================

/**
 * Partial product configuration schema.
 *
 * For AI-generated incremental updates and partial state changes.
 * All fields are optional but must pass validation when present.
 *
 * @remarks
 * Based on ConfigSchema.partial() to ensure consistent validation.
 * Does not weaken validation - each present field is fully validated.
 *
 * @example
 * // Valid partial update
 * const partial = PartialConfigSchema.parse({
 *   color: '#00ff00',
 *   material: 'metal'
 * });
 *
 * // Invalid partial (bad color)
 * PartialConfigSchema.parse({ color: 'red' }); // throws
 */
export const PartialConfigSchema = ConfigSchema.partial()
  .describe('Partial product configuration for incremental updates')

/**
 * Deep partial configuration schema.
 *
 * Allows partial nested objects (for future nested configurations).
 * Note: In Zod v4, deepPartial is not available on strict objects, using partial instead.
 */
export const DeepPartialConfigSchema = ConfigSchema.partial()
  .describe('Deep partial product configuration')

// ============================================================================
// Query Parameter Schemas
// ============================================================================

/**
 * Color query parameter schema.
 *
 * For URL query string validation. Accepts color without # prefix.
 *
 * @example
 * ColorQuerySchema.parse('FF5733') // '#FF5733'
 */
export const ColorQuerySchema = z
  .string()
  .trim()
  .transform((s) => (s.startsWith('#') ? s : `#${s}`))
  .pipe(HexColorSchema)
  .describe('Color query parameter (hex without #)')

/**
 * Material query parameter schema.
 */
export const MaterialQuerySchema = MaterialTypeSchema

/**
 * Numeric query parameter schema.
 *
 * Coerces string to number and validates unit interval.
 */
export const NumericQuerySchema = z
  .string()
  .transform((s) => parseFloat(s))
  .pipe(UnitIntervalSchema)
  .describe('Numeric query parameter (0-1)')

/**
 * Boolean query parameter schema.
 *
 * Coerces common boolean string representations.
 */
export const BooleanQuerySchema = z
  .string()
  .transform((s) => {
    const lower = s.toLowerCase()
    if (lower === 'true' || lower === '1' || lower === 'yes') return true
    if (lower === 'false' || lower === '0' || lower === 'no') return false
    return undefined
  })
  .pipe(z.boolean())
  .describe('Boolean query parameter')

/**
 * URL configuration query parameters schema.
 *
 * For parsing configuration from URL query strings.
 * All fields optional, validated when present.
 */
export const ConfigQuerySchema = z.object({
  color: ColorQuerySchema.optional(),
  material: MaterialQuerySchema.optional(),
  roughness: NumericQuerySchema.optional(),
  metalness: NumericQuerySchema.optional(),
  variant: SafeIdentifierSchema.optional(),
}).describe('URL query parameters for configuration')

// ============================================================================
// Validation Helpers
// ============================================================================

/**
 * Validates a full configuration.
 *
 * @param data - Data to validate
 * @returns Validation result
 *
 * @example
 * const result = validateConfig(userInput);
 * if (result.success) {
 *   const config = result.data;
 * } else {
 *   console.error(result.errors);
 * }
 */
export function validateConfig(
  data: unknown
): { success: true; data: ProductConfig } | { success: false; errors: ReturnType<typeof formatValidationErrors> } {
  const result = ConfigSchema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data as ProductConfig }
  }

  return {
    success: false,
    errors: formatValidationErrors(result.error),
  }
}

/**
 * Validates a partial configuration.
 *
 * @param data - Data to validate
 * @returns Validation result
 */
export function validatePartialConfig(
  data: unknown
): { success: true; data: PartialProductConfig } | { success: false; errors: ReturnType<typeof formatValidationErrors> } {
  const result = PartialConfigSchema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data as PartialProductConfig }
  }

  return {
    success: false,
    errors: formatValidationErrors(result.error),
  }
}

/**
 * Parses configuration or returns default.
 *
 * @param data - Data to parse
 * @returns Parsed config or default
 */
export function parseConfigOrDefault(data: unknown): ProductConfig {
  const result = ConfigSchema.safeParse(data)
  return result.success ? (result.data as ProductConfig) : DEFAULT_CONFIG
}

/**
 * Merges partial config with defaults.
 *
 * @param partial - Partial configuration
 * @returns Complete configuration
 */
export function mergeWithDefaults(partial: PartialProductConfig): ProductConfig {
  return {
    ...DEFAULT_CONFIG,
    ...partial,
    options: {
      ...DEFAULT_CONFIG.options,
      ...(partial.options ?? {}),
    },
  }
}

/**
 * Validates and merges partial config.
 *
 * @param data - Data to validate and merge
 * @param base - Base configuration (defaults to DEFAULT_CONFIG)
 * @returns Merged configuration or error
 */
export function validateAndMerge(
  data: unknown,
  base: ProductConfig = DEFAULT_CONFIG
): { success: true; data: ProductConfig } | { success: false; error: string } {
  const result = PartialConfigSchema.safeParse(data)

  if (!result.success) {
    return {
      success: false,
      error: getFirstErrorMessage(result.error),
    }
  }

  // Explicitly build merged config to satisfy exactOptionalPropertyTypes
  const partial = result.data
  const merged: ProductConfig = {
    color: partial.color ?? base.color,
    material: partial.material ?? base.material,
    roughness: partial.roughness ?? base.roughness,
    metalness: partial.metalness ?? base.metalness,
    variant: partial.variant ?? base.variant,
    options: {
      ...base.options,
      ...(partial.options ?? {}),
    },
  }

  return { success: true, data: merged }
}

// ============================================================================
// Type Exports
// ============================================================================

/**
 * Inferred type from ConfigSchema.
 * Should match ProductConfig from types/config.ts.
 */
export type InferredConfig = z.infer<typeof ConfigSchema>

/**
 * Inferred type from PartialConfigSchema.
 * Should match PartialProductConfig from types/config.ts.
 */
export type InferredPartialConfig = z.infer<typeof PartialConfigSchema>

/**
 * Inferred type from ConfigQuerySchema.
 */
export type InferredConfigQuery = z.infer<typeof ConfigQuerySchema>

// ============================================================================
// Re-exports for Convenience
// ============================================================================

export {
  formatValidationErrors,
  getFirstErrorMessage,
} from './common'
