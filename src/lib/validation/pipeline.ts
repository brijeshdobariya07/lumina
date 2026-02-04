/**
 * Validation Pipeline
 *
 * Centralized validation pipeline for all configuration data.
 * Implements: Input → Normalize → Validate → Sanitize → Approve → Apply
 *
 * @module lib/validation/pipeline
 *
 * @remarks
 * Pipeline Stages:
 * 1. Input - Accept raw data from any source
 * 2. Normalize - Standardize format (casing, trimming)
 * 3. Validate - Check against schema and rules
 * 4. Sanitize - Remove unsafe content
 * 5. Approve - Final safety guards
 * 6. Apply - Return safe configuration
 *
 * Every stage is explicit and cannot be skipped.
 *
 * @example
 * const result = validateConfiguration(rawInput);
 * if (result.success) {
 *   applyConfig(result.config);
 * } else {
 *   handleError(result.error);
 * }
 */

import { PartialConfigSchema, ConfigSchema } from '@/lib/schemas'
import type { ProductConfig, PartialProductConfig, MaterialType } from '@/types/config'
import { DEFAULT_CONFIG, MATERIAL_TYPES } from '@/types/config'
import {
  checkBusinessRules,
  getSuggestions,
  autoCorrectForMaterial,
} from './rules'
import {
  runSafetyGuards,
  checkPartialSafety,
} from './guards'

// ============================================================================
// Types
// ============================================================================

/**
 * Error classification types.
 */
export type ErrorClass =
  | 'recoverable' // Can be fixed automatically
  | 'non-recoverable' // Requires user intervention
  | 'security' // Security-related issue
  | 'user-caused' // Invalid user input
  | 'system-caused' // Internal system error

/**
 * Validation error with classification.
 */
export interface ValidationError {
  /** Error code */
  code: string
  /** Error message */
  message: string
  /** Error classification */
  classification: ErrorClass
  /** Affected field (if specific) */
  field?: string
  /** Original value that caused error */
  value?: unknown
  /** Suggested fix */
  suggestion?: unknown
}

/**
 * Successful validation result.
 */
export interface ValidationSuccess {
  success: true
  /** Validated and sanitized configuration */
  config: ProductConfig
  /** Any warnings generated */
  warnings: string[]
  /** Whether auto-correction was applied */
  corrected: boolean
}

/**
 * Failed validation result.
 */
export interface ValidationFailure {
  success: false
  /** Primary error */
  error: ValidationError
  /** All errors encountered */
  errors: ValidationError[]
  /** Fallback configuration to use */
  fallback: ProductConfig
}

/**
 * Validation result (success or failure).
 */
export type ValidationResult = ValidationSuccess | ValidationFailure

/**
 * Partial validation result.
 */
export interface PartialValidationResult {
  success: boolean
  /** Validated partial config (if success) */
  config?: PartialProductConfig
  /** Errors (if failure) */
  errors?: ValidationError[]
  /** Warnings */
  warnings: string[]
}

/**
 * Pipeline stage result.
 */
interface StageResult<T> {
  success: boolean
  data?: T
  error?: ValidationError
}

// ============================================================================
// Normalization
// ============================================================================

/**
 * Normalizes a hex color to uppercase 6-digit format.
 *
 * @param color - Raw color string
 * @returns Normalized color or null if invalid
 */
function normalizeColor(color: unknown): string | null {
  if (typeof color !== 'string') return null

  let normalized = color.trim().toUpperCase()

  // Expand 3-digit to 6-digit
  if (/^#[0-9A-F]{3}$/.test(normalized)) {
    const [, r, g, b] = normalized.match(/^#(.)(.)(.)$/) ?? []
    if (r && g && b) {
      normalized = `#${r}${r}${g}${g}${b}${b}`
    }
  }

  // Validate final format
  if (/^#[0-9A-F]{6}$/.test(normalized)) {
    return normalized
  }

  return null
}

/**
 * Normalizes a numeric value to unit interval [0, 1].
 *
 * @param value - Raw value
 * @param clamp - Whether to clamp to range
 * @returns Normalized number or null
 */
function normalizeUnitValue(value: unknown, clamp: boolean = false): number | null {
  if (typeof value !== 'number' || isNaN(value)) {
    return null
  }

  if (clamp) {
    return Math.max(0, Math.min(1, value))
  }

  if (value < 0 || value > 1) {
    return null
  }

  return value
}

/**
 * Normalizes a material type.
 *
 * @param material - Raw material value
 * @returns Normalized material or null
 */
function normalizeMaterial(material: unknown): MaterialType | null {
  if (typeof material !== 'string') return null

  const normalized = material.trim().toLowerCase()
  if (MATERIAL_TYPES.includes(normalized as MaterialType)) {
    return normalized as MaterialType
  }

  return null
}

/**
 * Normalizes a string value (trim, validate).
 *
 * @param value - Raw string
 * @param maxLength - Maximum length
 * @returns Normalized string or null
 */
function normalizeString(value: unknown, maxLength: number = 100): string | null {
  if (typeof value !== 'string') return null

  const normalized = value.trim()
  if (normalized.length === 0 || normalized.length > maxLength) {
    return null
  }

  return normalized
}

// ============================================================================
// Sanitization
// ============================================================================

/**
 * Removes potentially dangerous characters from a string.
 *
 * @param value - String to sanitize
 * @returns Sanitized string
 */
function sanitizeString(value: string): string {
  return value
    // Remove control characters
    // eslint-disable-next-line no-control-regex
    .replace(/[\x00-\x1F\x7F]/g, '')
    // Remove potential script tags
    .replace(/<[^>]*>/g, '')
    // Remove template injection patterns
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/\$\{[^}]*\}/g, '')
}

/**
 * Sanitizes option keys.
 *
 * @param options - Options object
 * @returns Sanitized options
 */
function sanitizeOptions(options: Record<string, boolean>): Record<string, boolean> {
  const sanitized: Record<string, boolean> = {}

  for (const [key, value] of Object.entries(options)) {
    // Only allow alphanumeric keys with underscores
    if (/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key) && typeof value === 'boolean') {
      sanitized[key] = value
    }
  }

  return sanitized
}

// ============================================================================
// Pipeline Stages
// ============================================================================

/**
 * Stage 1: Input validation (schema check).
 *
 * @param data - Raw input data
 * @returns Stage result
 */
function stageInput(data: unknown): StageResult<ProductConfig> {
  const result = ConfigSchema.safeParse(data)

  if (!result.success) {
    const firstIssue = result.error.issues[0]
    const fieldPath = firstIssue?.path.join('.')
    const error: ValidationError = {
      code: 'INVALID_INPUT',
      message: firstIssue?.message ?? 'Invalid configuration data',
      classification: 'user-caused',
    }
    if (fieldPath) {
      error.field = fieldPath
    }
    return { success: false, error }
  }

  return { success: true, data: result.data as ProductConfig }
}

/**
 * Stage 2: Normalization.
 *
 * @param config - Parsed config
 * @returns Stage result
 */
function stageNormalize(config: ProductConfig): StageResult<ProductConfig> {
  const normalizedColor = normalizeColor(config.color)
  if (!normalizedColor) {
    return {
      success: false,
      error: {
        code: 'INVALID_COLOR',
        message: `Invalid color format: ${config.color}`,
        classification: 'user-caused',
        field: 'color',
        value: config.color,
      },
    }
  }

  const normalizedMaterial = normalizeMaterial(config.material)
  if (!normalizedMaterial) {
    return {
      success: false,
      error: {
        code: 'INVALID_MATERIAL',
        message: `Invalid material: ${config.material}`,
        classification: 'user-caused',
        field: 'material',
        value: config.material,
      },
    }
  }

  return {
    success: true,
    data: {
      ...config,
      color: normalizedColor,
      material: normalizedMaterial,
      variant: config.variant.trim(),
    },
  }
}

/**
 * Stage 3: Business rule validation.
 *
 * @param config - Normalized config
 * @returns Stage result with warnings
 */
function stageValidate(config: ProductConfig): StageResult<ProductConfig> & { warnings: string[] } {
  const violations = checkBusinessRules(config)
  const errors = violations.filter((v) => v.severity === 'error')
  const warnings = violations.filter((v) => v.severity === 'warning')

  if (errors.length > 0) {
    const firstError = errors[0]!
    return {
      success: false,
      warnings: warnings.map((w) => w.message),
      error: {
        code: 'BUSINESS_RULE_VIOLATION',
        message: firstError.message,
        classification: 'user-caused',
        field: firstError.field,
        suggestion: firstError.suggestion,
      },
    }
  }

  // Auto-correct warnings if possible
  let corrected = config
  if (warnings.length > 0) {
    const suggestions = getSuggestions(warnings)
    corrected = { ...config, ...suggestions }
  }

  return {
    success: true,
    data: corrected,
    warnings: warnings.map((w) => w.message),
  }
}

/**
 * Stage 4: Sanitization.
 *
 * @param config - Validated config
 * @returns Stage result
 */
function stageSanitize(config: ProductConfig): StageResult<ProductConfig> {
  return {
    success: true,
    data: {
      ...config,
      color: sanitizeString(config.color),
      variant: sanitizeString(config.variant),
      options: sanitizeOptions(config.options),
    },
  }
}

/**
 * Stage 5: Safety guard approval.
 *
 * @param config - Sanitized config
 * @returns Stage result
 */
function stageApprove(config: ProductConfig): StageResult<ProductConfig> {
  const result = runSafetyGuards(config)

  if (!result.safe) {
    const firstFailure = result.failures[0]
    return {
      success: false,
      error: {
        code: 'SAFETY_GUARD_FAILED',
        message: firstFailure?.reason ?? 'Safety check failed',
        classification: firstFailure?.recovery === 'reject' ? 'security' : 'recoverable',
      },
    }
  }

  return { success: true, data: config }
}

// ============================================================================
// Main Pipeline
// ============================================================================

/**
 * Runs the complete validation pipeline on raw configuration data.
 *
 * Pipeline: Input → Normalize → Validate → Sanitize → Approve → Apply
 *
 * @param data - Raw configuration data
 * @param lastValid - Last known valid config for fallback
 * @returns Validation result
 *
 * @example
 * const result = validateConfiguration(userInput);
 * if (result.success) {
 *   store.setConfig(result.config);
 * } else {
 *   showError(result.error.message);
 *   // Can still use result.fallback if needed
 * }
 */
export function validateConfiguration(
  data: unknown,
  lastValid: ProductConfig = DEFAULT_CONFIG
): ValidationResult {
  const allWarnings: string[] = []
  let corrected = false
  let currentConfig: ProductConfig

  // Stage 1: Input
  const inputResult = stageInput(data)
  if (!inputResult.success || !inputResult.data) {
    return {
      success: false,
      error: inputResult.error!,
      errors: [inputResult.error!],
      fallback: lastValid,
    }
  }
  currentConfig = inputResult.data

  // Stage 2: Normalize
  const normalizeResult = stageNormalize(currentConfig)
  if (!normalizeResult.success || !normalizeResult.data) {
    return {
      success: false,
      error: normalizeResult.error!,
      errors: [normalizeResult.error!],
      fallback: lastValid,
    }
  }
  currentConfig = normalizeResult.data

  // Stage 3: Validate
  const validateResult = stageValidate(currentConfig)
  allWarnings.push(...validateResult.warnings)
  if (!validateResult.success) {
    // Try auto-correction
    const suggestions = getSuggestions(checkBusinessRules(currentConfig))
    if (Object.keys(suggestions).length > 0) {
      const correctedConfig = autoCorrectForMaterial({
        ...currentConfig,
        ...suggestions,
      })
      // Retry validation with corrected config
      const retryResult = stageValidate(correctedConfig)
      if (retryResult.success && retryResult.data) {
        corrected = true
        currentConfig = retryResult.data
      } else {
        return {
          success: false,
          error: validateResult.error!,
          errors: [validateResult.error!],
          fallback: lastValid,
        }
      }
    } else {
      return {
        success: false,
        error: validateResult.error!,
        errors: [validateResult.error!],
        fallback: lastValid,
      }
    }
  } else if (validateResult.data) {
    currentConfig = validateResult.data
  }

  // Stage 4: Sanitize
  const sanitizeResult = stageSanitize(currentConfig)
  if (!sanitizeResult.success || !sanitizeResult.data) {
    return {
      success: false,
      error: sanitizeResult.error!,
      errors: [sanitizeResult.error!],
      fallback: lastValid,
    }
  }
  currentConfig = sanitizeResult.data

  // Stage 5: Approve
  const approveResult = stageApprove(currentConfig)
  if (!approveResult.success || !approveResult.data) {
    return {
      success: false,
      error: approveResult.error!,
      errors: [approveResult.error!],
      fallback: lastValid,
    }
  }

  return {
    success: true,
    config: approveResult.data,
    warnings: allWarnings,
    corrected,
  }
}

// ============================================================================
// Partial Validation
// ============================================================================

/**
 * Validates a partial configuration update.
 *
 * Less strict than full validation, only checks provided fields.
 *
 * @param data - Partial configuration data
 * @returns Validation result
 */
export function validatePartialConfiguration(
  data: unknown
): PartialValidationResult {
  const warnings: string[] = []
  const errors: ValidationError[] = []

  // Schema validation
  const schemaResult = PartialConfigSchema.safeParse(data)
  if (!schemaResult.success) {
    const firstIssue = schemaResult.error.issues[0]
    const fieldPath = firstIssue?.path.join('.')
    const error: ValidationError = {
      code: 'INVALID_PARTIAL',
      message: firstIssue?.message ?? 'Invalid partial configuration',
      classification: 'user-caused',
    }
    if (fieldPath) {
      error.field = fieldPath
    }
    errors.push(error)
    return { success: false, errors, warnings }
  }

  const partial = schemaResult.data as PartialProductConfig

  // Safety guards for partial
  const guardFailures = checkPartialSafety(partial)
  if (guardFailures.length > 0) {
    for (const failure of guardFailures) {
      errors.push({
        code: failure.guardId,
        message: failure.reason ?? 'Safety check failed',
        classification: failure.recovery === 'reject' ? 'security' : 'recoverable',
      })
    }
    return { success: false, errors, warnings }
  }

  // Normalize values
  const normalized: PartialProductConfig = {}

  if (partial.color !== undefined) {
    const normalizedColor = normalizeColor(partial.color)
    if (normalizedColor) {
      normalized.color = normalizedColor
    } else {
      errors.push({
        code: 'INVALID_COLOR',
        message: `Invalid color format: ${partial.color}`,
        classification: 'user-caused',
        field: 'color',
        value: partial.color,
      })
    }
  }

  if (partial.material !== undefined) {
    const normalizedMaterial = normalizeMaterial(partial.material)
    if (normalizedMaterial) {
      normalized.material = normalizedMaterial
    } else {
      errors.push({
        code: 'INVALID_MATERIAL',
        message: `Invalid material: ${partial.material}`,
        classification: 'user-caused',
        field: 'material',
        value: partial.material,
      })
    }
  }

  if (partial.roughness !== undefined) {
    const normalizedRoughness = normalizeUnitValue(partial.roughness, true)
    if (normalizedRoughness !== null) {
      normalized.roughness = normalizedRoughness
      if (normalizedRoughness !== partial.roughness) {
        warnings.push(`Roughness clamped to valid range: ${normalizedRoughness}`)
      }
    }
  }

  if (partial.metalness !== undefined) {
    const normalizedMetalness = normalizeUnitValue(partial.metalness, true)
    if (normalizedMetalness !== null) {
      normalized.metalness = normalizedMetalness
      if (normalizedMetalness !== partial.metalness) {
        warnings.push(`Metalness clamped to valid range: ${normalizedMetalness}`)
      }
    }
  }

  if (partial.variant !== undefined) {
    const normalizedVariant = normalizeString(partial.variant)
    if (normalizedVariant) {
      normalized.variant = sanitizeString(normalizedVariant)
    } else {
      errors.push({
        code: 'INVALID_VARIANT',
        message: 'Variant cannot be empty',
        classification: 'user-caused',
        field: 'variant',
      })
    }
  }

  if (partial.options !== undefined) {
    normalized.options = sanitizeOptions(partial.options)
  }

  if (errors.length > 0) {
    return { success: false, errors, warnings }
  }

  return { success: true, config: normalized, warnings }
}

// ============================================================================
// Merge with Validation
// ============================================================================

/**
 * Merges a partial config with a base config with full validation.
 *
 * @param partial - Partial configuration to merge
 * @param base - Base configuration
 * @returns Validation result with merged config
 */
export function mergeAndValidate(
  partial: PartialProductConfig,
  base: ProductConfig = DEFAULT_CONFIG
): ValidationResult {
  // First validate the partial
  const partialResult = validatePartialConfiguration(partial)
  if (!partialResult.success) {
    const errors = partialResult.errors ?? []
    const firstError = errors[0] ?? {
      code: 'UNKNOWN',
      message: 'Validation failed',
      classification: 'system-caused' as const,
    }
    return {
      success: false,
      error: firstError,
      errors,
      fallback: base,
    }
  }

  // Merge with base
  const merged: ProductConfig = {
    color: partialResult.config?.color ?? base.color,
    material: partialResult.config?.material ?? base.material,
    roughness: partialResult.config?.roughness ?? base.roughness,
    metalness: partialResult.config?.metalness ?? base.metalness,
    variant: partialResult.config?.variant ?? base.variant,
    options: { ...base.options, ...(partialResult.config?.options ?? {}) },
  }

  // Run full validation on merged result
  return validateConfiguration(merged, base)
}

// ============================================================================
// Quick Validators
// ============================================================================

/**
 * Quick check if data is a valid full configuration.
 *
 * @param data - Data to check
 * @returns Whether data is valid
 */
export function isValidConfig(data: unknown): data is ProductConfig {
  return validateConfiguration(data).success
}

/**
 * Quick check if data is a valid partial configuration.
 *
 * @param data - Data to check
 * @returns Whether data is valid
 */
export function isValidPartialConfig(data: unknown): data is PartialProductConfig {
  return validatePartialConfiguration(data).success
}

/**
 * Ensures a configuration is valid, returning default if not.
 *
 * @param data - Data to validate
 * @returns Valid configuration
 */
export function ensureValidConfig(data: unknown): ProductConfig {
  const result = validateConfiguration(data)
  return result.success ? result.config : result.fallback
}

// ============================================================================
// Error Helpers
// ============================================================================

/**
 * Gets a user-friendly error message from validation result.
 *
 * @param result - Validation result
 * @returns User-friendly error message
 */
export function getValidationErrorMessage(result: ValidationFailure): string {
  const error = result.error

  switch (error.classification) {
    case 'security':
      return 'Invalid input detected. Please check your data.'
    case 'user-caused':
      return error.message
    case 'recoverable':
      return `${error.message} (auto-correction attempted)`
    case 'non-recoverable':
      return 'Configuration error. Using default settings.'
    case 'system-caused':
    default:
      return 'An error occurred. Please try again.'
  }
}
