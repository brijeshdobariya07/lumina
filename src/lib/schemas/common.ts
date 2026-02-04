/**
 * Common Zod Schema Utilities
 *
 * Shared validation helpers, normalization functions, and error formatters
 * for use across all schema definitions.
 *
 * @module lib/schemas/common
 *
 * @remarks
 * Security Principles:
 * - Never trust external input
 * - Validate at system boundaries
 * - Provide meaningful error messages
 * - Hide internal details in production
 *
 * Performance Notes:
 * - Schemas are cached by Zod
 * - Avoid heavy transforms
 * - No deep recursion
 */

import { z } from 'zod'

// ============================================================================
// Constants
// ============================================================================

/**
 * Maximum input lengths for validation.
 */
export const INPUT_LIMITS = {
  /** Maximum chat message length */
  CHAT_MESSAGE: 1000,
  /** Maximum prompt length */
  PROMPT: 2000,
  /** Maximum variant identifier length */
  VARIANT: 100,
  /** Maximum option key length */
  OPTION_KEY: 50,
  /** Maximum options count */
  MAX_OPTIONS: 20,
} as const

/**
 * Regex patterns for validation.
 */
export const PATTERNS = {
  /** Valid hex color pattern (#RRGGBB or #RGB) */
  HEX_COLOR: /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/,
  /** Valid hex color pattern (strict 6-digit) */
  HEX_COLOR_STRICT: /^#[0-9A-Fa-f]{6}$/,
  /** Alphanumeric with hyphens and underscores */
  SAFE_IDENTIFIER: /^[a-zA-Z0-9_-]+$/,
  /** Control characters to reject (intentionally matches control chars for security) */
  // eslint-disable-next-line no-control-regex
  CONTROL_CHARS: /[\x00-\x1F\x7F]/,
} as const

// ============================================================================
// Normalization Utilities
// ============================================================================

/**
 * Normalizes a hex color to uppercase 6-digit format.
 *
 * @param color - Input color string
 * @returns Normalized color string
 *
 * @example
 * normalizeHexColor('#abc') // '#AABBCC'
 * normalizeHexColor('#aabbcc') // '#AABBCC'
 */
export function normalizeHexColor(color: string): string {
  // Remove leading/trailing whitespace
  const trimmed = color.trim()

  // Expand 3-digit to 6-digit
  if (/^#[0-9A-Fa-f]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed.match(/^#(.)(.)(.)$/) ?? []
    if (r && g && b) {
      return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
    }
  }

  // Normalize to uppercase
  return trimmed.toUpperCase()
}

/**
 * Clamps a number to a range.
 *
 * @param value - Input value
 * @param min - Minimum bound
 * @param max - Maximum bound
 * @returns Clamped value
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Removes control characters from a string.
 *
 * @param input - Input string
 * @returns Sanitized string
 */
export function removeControlChars(input: string): string {
  return input.replace(PATTERNS.CONTROL_CHARS, '')
}

// ============================================================================
// Base Schemas
// ============================================================================

/**
 * Hex color schema with normalization.
 *
 * Accepts both 3-digit and 6-digit hex colors.
 * Normalizes to uppercase 6-digit format.
 *
 * @example
 * HexColorSchema.parse('#ff0000') // '#FF0000'
 * HexColorSchema.parse('#f00') // '#FF0000'
 */
export const HexColorSchema = z
  .string()
  .trim()
  .regex(PATTERNS.HEX_COLOR, 'Invalid hex color format. Expected #RGB or #RRGGBB')
  .transform(normalizeHexColor)
  .describe('Product color as hex value (e.g., #FF5733 or #F53)')

/**
 * Strict hex color schema (6-digit only, no transform).
 *
 * Use when normalized colors are expected.
 */
export const StrictHexColorSchema = z
  .string()
  .trim()
  .regex(PATTERNS.HEX_COLOR_STRICT, 'Invalid hex color format. Expected #RRGGBB')
  .transform((s) => s.toUpperCase())
  .describe('Product color as 6-digit hex value (e.g., #FF5733)')

/**
 * Unit interval schema (0 to 1).
 *
 * Used for roughness, metalness, and similar properties.
 */
export const UnitIntervalSchema = z
  .number()
  .min(0, 'Value must be at least 0')
  .max(1, 'Value must be at most 1')
  .describe('Numeric value from 0 to 1')

/**
 * Clamped unit interval schema.
 *
 * Automatically clamps values to [0, 1] range.
 */
export const ClampedUnitIntervalSchema = z
  .number()
  .transform((v) => clamp(v, 0, 1))
  .describe('Numeric value clamped to 0-1 range')

/**
 * Safe identifier schema.
 *
 * For variant IDs, option keys, and similar identifiers.
 */
export const SafeIdentifierSchema = z
  .string()
  .trim()
  .min(1, 'Identifier cannot be empty')
  .max(INPUT_LIMITS.VARIANT, `Identifier too long (max ${INPUT_LIMITS.VARIANT} chars)`)
  .regex(PATTERNS.SAFE_IDENTIFIER, 'Identifier can only contain letters, numbers, hyphens, and underscores')
  .describe('Safe alphanumeric identifier')

/**
 * Chat message input schema.
 *
 * Validates user chat messages with length and content checks.
 */
export const ChatMessageSchema = z
  .string()
  .trim()
  .min(1, 'Message cannot be empty')
  .max(INPUT_LIMITS.CHAT_MESSAGE, `Message too long (max ${INPUT_LIMITS.CHAT_MESSAGE} chars)`)
  .refine(
    (s) => !PATTERNS.CONTROL_CHARS.test(s),
    'Message contains invalid characters'
  )
  .describe('User chat message')

/**
 * Prompt input schema.
 *
 * Validates AI prompts with length and content checks.
 */
export const PromptSchema = z
  .string()
  .trim()
  .min(1, 'Prompt cannot be empty')
  .max(INPUT_LIMITS.PROMPT, `Prompt too long (max ${INPUT_LIMITS.PROMPT} chars)`)
  .refine(
    (s) => !PATTERNS.CONTROL_CHARS.test(s),
    'Prompt contains invalid characters'
  )
  .describe('AI prompt text')

// ============================================================================
// Error Formatting
// ============================================================================

/**
 * Formatted validation error.
 */
export interface FormattedValidationError {
  /** Field path (e.g., 'config.color') */
  path: string
  /** Human-readable error message */
  message: string
  /** Error code for programmatic handling */
  code: string
}

/**
 * Formats Zod validation errors into a structured, user-friendly format.
 *
 * @param error - Zod error object
 * @param hideInternals - Whether to hide internal details (default: true in production)
 * @returns Array of formatted errors
 *
 * @example
 * try {
 *   ConfigSchema.parse(invalidData)
 * } catch (error) {
 *   if (error instanceof z.ZodError) {
 *     const formatted = formatValidationErrors(error)
 *     console.log(formatted)
 *   }
 * }
 */
export function formatValidationErrors(
  error: z.ZodError,
  hideInternals = process.env.NODE_ENV === 'production'
): FormattedValidationError[] {
  // Zod v4 uses 'issues' instead of 'errors'
  const issues = error.issues ?? []

  return issues.map((issue: z.ZodIssue) => {
    const path = issue.path.join('.')
    const code = issue.code

    // Provide user-friendly messages
    let message: string
    if (hideInternals) {
      // Generic messages for production
      message = getGenericErrorMessage(code, path)
    } else {
      // Detailed messages for development
      message = issue.message
    }

    return { path: path || 'root', message, code }
  })
}

/**
 * Gets a generic error message for a Zod error code.
 *
 * @param code - Zod error code
 * @param path - Field path
 * @returns User-friendly error message
 */
function getGenericErrorMessage(code: string, path: string): string {
  const field = path || 'input'

  switch (code) {
    case 'invalid_type':
      return `Invalid ${field} type`
    case 'invalid_string':
      return `Invalid ${field} format`
    case 'too_small':
      return `${field} is too short`
    case 'too_big':
      return `${field} is too long`
    case 'invalid_enum_value':
      return `Invalid ${field} value`
    case 'custom':
      return `Invalid ${field}`
    default:
      return `Validation error for ${field}`
  }
}

/**
 * Extracts the first error message from a Zod error.
 *
 * Useful for displaying a single error to users.
 *
 * @param error - Zod error object
 * @returns First error message or default message
 */
export function getFirstErrorMessage(error: z.ZodError): string {
  // Zod v4 uses 'issues' instead of 'errors'
  const issues = error.issues ?? []
  const firstError = issues[0]
  if (!firstError) return 'Validation failed'

  const path = firstError.path.join('.')
  return path ? `${path}: ${firstError.message}` : firstError.message
}

/**
 * Creates a validation result object.
 *
 * @param schema - Zod schema
 * @param data - Data to validate
 * @returns Validation result with success/error
 */
export function validateSafe<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; errors: FormattedValidationError[] } {
  const result = schema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  }

  return {
    success: false,
    errors: formatValidationErrors(result.error),
  }
}

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Checks if a value is a valid hex color string.
 *
 * @param value - Value to check
 * @returns True if valid hex color
 */
export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && PATTERNS.HEX_COLOR.test(value)
}

/**
 * Checks if a value is in the unit interval [0, 1].
 *
 * @param value - Value to check
 * @returns True if in unit interval
 */
export function isUnitInterval(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1
}
