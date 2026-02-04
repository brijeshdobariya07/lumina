/**
 * AI Response Zod Schemas
 *
 * Validation schemas for AI-generated configuration outputs.
 * Ensures all AI responses are safe and conform to expected formats.
 *
 * @module lib/schemas/ai-response
 *
 * @remarks
 * AI Safety Principles:
 * - Never trust raw AI output
 * - Validate all generated data
 * - Provide fallback paths
 * - Be retry-safe
 *
 * Schema Categories:
 * 1. Full AI response schema
 * 2. Streaming chunk schema
 * 3. Error response schema
 * 4. Input request schema
 *
 * @example
 * // Validate AI response
 * const result = AIResponseSchema.safeParse(aiOutput);
 * if (result.success) {
 *   applyConfig(result.data.config);
 * }
 */

import { z } from 'zod'
import {
  PartialConfigSchema,
  ConfigSchema,
} from './config'
import {
  ChatMessageSchema,
  formatValidationErrors,
  getFirstErrorMessage,
  INPUT_LIMITS,
} from './common'
import type { PartialProductConfig } from '@/types/config'

// ============================================================================
// AI Response Schemas
// ============================================================================

/**
 * AI confidence level.
 *
 * Indicates how confident the AI is in its interpretation.
 * May be used for UI indicators or fallback decisions.
 */
export const ConfidenceLevelSchema = z
  .enum(['high', 'medium', 'low'])
  .describe('AI confidence in the generated configuration')

/**
 * AI warning message schema.
 *
 * Structured warning from AI about the interpretation.
 */
export const AIWarningSchema = z.object({
  /** Warning code for programmatic handling */
  code: z.string().min(1).max(50),
  /** Human-readable warning message */
  message: z.string().min(1).max(500),
}).describe('AI warning message')

/**
 * Full AI configuration response schema.
 *
 * Used for complete AI responses (non-streaming).
 * Contains the generated configuration and optional metadata.
 *
 * @remarks
 * The config field uses PartialConfigSchema since AI may only
 * modify specific fields based on user request.
 *
 * @example
 * const response = AIConfigResponseSchema.parse({
 *   config: { color: '#FF0000', material: 'metal' },
 *   confidence: 'high',
 *   warnings: []
 * });
 */
export const AIConfigResponseSchema = z.object({
  /**
   * Generated partial configuration.
   * Only includes fields the AI determined should change.
   */
  config: PartialConfigSchema
    .describe('AI-generated partial configuration'),

  /**
   * AI confidence level (optional, for future use).
   */
  confidence: ConfidenceLevelSchema.optional()
    .describe('AI confidence in interpretation'),

  /**
   * Warnings about the interpretation (optional).
   */
  warnings: z.array(AIWarningSchema).optional()
    .describe('Warnings about the AI interpretation'),

}).strict().describe('AI configuration generation response')

/**
 * Streaming chunk schema.
 *
 * For validating partial objects during streaming.
 * More permissive than full response to allow incremental updates.
 *
 * @example
 * // During streaming, chunks may be incomplete
 * const chunk = AIStreamingChunkSchema.parse({
 *   config: { color: '#FF' } // Partial color being typed
 * });
 */
export const AIStreamingChunkSchema = z.object({
  /**
   * Partial configuration (may be incomplete during streaming).
   */
  config: z.record(z.string(), z.unknown()).optional()
    .describe('Partial streaming configuration'),

  /**
   * Stream completion flag.
   */
  done: z.boolean().optional()
    .describe('Whether streaming is complete'),

}).describe('AI streaming chunk')

/**
 * Final validated streaming result schema.
 *
 * Applied after streaming completes to validate the full result.
 */
export const AIStreamingResultSchema = AIConfigResponseSchema
  .describe('Final validated AI streaming result')

// ============================================================================
// AI Request Schemas
// ============================================================================

/**
 * AI configuration request schema.
 *
 * Validates input before sending to AI.
 *
 * @example
 * const request = AIConfigRequestSchema.parse({
 *   message: 'Make it blue and shiny',
 *   currentConfig: existingConfig
 * });
 */
export const AIConfigRequestSchema = z.object({
  /**
   * User's natural language message.
   */
  message: ChatMessageSchema
    .describe('User request message'),

  /**
   * Current configuration for context.
   */
  currentConfig: ConfigSchema
    .describe('Current product configuration'),

}).strict().describe('AI configuration request')

/**
 * Simple AI prompt schema.
 *
 * For basic text-only prompts without configuration context.
 */
export const AIPromptSchema = z.object({
  /**
   * User prompt text.
   */
  prompt: z
    .string()
    .trim()
    .min(1, 'Prompt cannot be empty')
    .max(INPUT_LIMITS.PROMPT, `Prompt too long (max ${INPUT_LIMITS.PROMPT} chars)`)
    .describe('User prompt text'),

}).strict().describe('Simple AI prompt')

// ============================================================================
// AI Error Schemas
// ============================================================================

/**
 * AI error codes.
 */
export const AIErrorCodeSchema = z.enum([
  'RATE_LIMIT',
  'TIMEOUT',
  'INVALID_RESPONSE',
  'VALIDATION_FAILED',
  'PROVIDER_ERROR',
  'UNKNOWN',
]).describe('AI error code')

/**
 * AI error response schema.
 *
 * Structured error response from AI operations.
 *
 * @example
 * const error = AIErrorResponseSchema.parse({
 *   success: false,
 *   error: {
 *     code: 'RATE_LIMIT',
 *     message: 'Too many requests. Please wait a moment.',
 *     retryAfter: 30
 *   }
 * });
 */
export const AIErrorResponseSchema = z.object({
  /**
   * Always false for error responses.
   */
  success: z.literal(false),

  /**
   * Error details.
   */
  error: z.object({
    /** Error code for programmatic handling */
    code: AIErrorCodeSchema,
    /** Human-readable error message */
    message: z.string().min(1).max(500),
    /** Retry delay in seconds (for rate limit errors) */
    retryAfter: z.number().int().positive().optional(),
  }),

}).strict().describe('AI error response')

/**
 * AI success response schema.
 *
 * Successful response from AI operations.
 */
export const AISuccessResponseSchema = z.object({
  /**
   * Always true for success responses.
   */
  success: z.literal(true),

  /**
   * Generated configuration.
   */
  config: PartialConfigSchema,

  /**
   * Optional metadata.
   */
  meta: z.object({
    confidence: ConfidenceLevelSchema.optional(),
    warnings: z.array(AIWarningSchema).optional(),
    processingTime: z.number().positive().optional(),
  }).optional(),

}).strict().describe('AI success response')

/**
 * Combined AI response schema (success or error).
 *
 * Use this for handling both success and error cases.
 *
 * @example
 * const response = AIResponseSchema.parse(apiResult);
 * if (response.success) {
 *   applyConfig(response.config);
 * } else {
 *   showError(response.error.message);
 * }
 */
export const AIResponseSchema = z.discriminatedUnion('success', [
  AISuccessResponseSchema,
  AIErrorResponseSchema,
]).describe('AI response (success or error)')

// ============================================================================
// Validation Helpers
// ============================================================================

/**
 * Validates AI configuration response.
 *
 * @param data - Data to validate
 * @returns Validation result with typed data
 */
export function validateAIResponse(
  data: unknown
): { success: true; data: z.infer<typeof AIConfigResponseSchema> } | { success: false; error: string } {
  const result = AIConfigResponseSchema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  }

  return {
    success: false,
    error: getFirstErrorMessage(result.error),
  }
}

/**
 * Validates AI request before sending.
 *
 * @param data - Request data
 * @returns Validation result
 */
export function validateAIRequest(
  data: unknown
): { success: true; data: z.infer<typeof AIConfigRequestSchema> } | { success: false; error: string } {
  const result = AIConfigRequestSchema.safeParse(data)

  if (result.success) {
    return { success: true, data: result.data }
  }

  return {
    success: false,
    error: getFirstErrorMessage(result.error),
  }
}

/**
 * Safely extracts configuration from AI response.
 *
 * Returns null if validation fails (safe for AI output).
 *
 * @param data - AI response data
 * @returns Validated partial config or null
 */
export function extractConfigFromResponse(data: unknown): PartialProductConfig | null {
  const result = AIConfigResponseSchema.safeParse(data)

  if (result.success) {
    // Build clean partial config to satisfy exactOptionalPropertyTypes
    const config = result.data.config
    const partial: PartialProductConfig = {}

    if (config.color !== undefined) partial.color = config.color
    if (config.material !== undefined) partial.material = config.material
    if (config.roughness !== undefined) partial.roughness = config.roughness
    if (config.metalness !== undefined) partial.metalness = config.metalness
    if (config.variant !== undefined) partial.variant = config.variant
    if (config.options !== undefined) partial.options = config.options

    return partial
  }

  // Log validation failure in development
  if (process.env.NODE_ENV === 'development') {
    console.warn('[AI Response Validation Failed]', formatValidationErrors(result.error))
  }

  return null
}

/**
 * Creates a standardized error response.
 *
 * @param code - Error code
 * @param message - Error message
 * @param retryAfter - Optional retry delay
 * @returns Formatted error response
 */
export function createErrorResponse(
  code: z.infer<typeof AIErrorCodeSchema>,
  message: string,
  retryAfter?: number
): z.infer<typeof AIErrorResponseSchema> {
  return {
    success: false,
    error: {
      code,
      message,
      ...(retryAfter !== undefined && { retryAfter }),
    },
  }
}

/**
 * Creates a standardized success response.
 *
 * @param config - Generated configuration
 * @param meta - Optional metadata
 * @returns Formatted success response
 */
export function createSuccessResponse(
  config: PartialProductConfig,
  meta?: {
    confidence?: z.infer<typeof ConfidenceLevelSchema>
    warnings?: z.infer<typeof AIWarningSchema>[]
    processingTime?: number
  }
): z.infer<typeof AISuccessResponseSchema> {
  return {
    success: true,
    config,
    ...(meta && { meta }),
  }
}

// ============================================================================
// Type Exports
// ============================================================================

/**
 * Inferred types from AI schemas.
 */
export type InferredAIConfigResponse = z.infer<typeof AIConfigResponseSchema>
export type InferredAIConfigRequest = z.infer<typeof AIConfigRequestSchema>
export type InferredAIResponse = z.infer<typeof AIResponseSchema>
export type InferredAIErrorResponse = z.infer<typeof AIErrorResponseSchema>
export type InferredAISuccessResponse = z.infer<typeof AISuccessResponseSchema>
export type InferredConfidenceLevel = z.infer<typeof ConfidenceLevelSchema>
export type InferredAIWarning = z.infer<typeof AIWarningSchema>
export type InferredAIErrorCode = z.infer<typeof AIErrorCodeSchema>

// ============================================================================
// Re-exports for Convenience
// ============================================================================

export {
  PartialConfigSchema,
  ConfigSchema,
  formatValidationErrors,
  getFirstErrorMessage,
} from './config'
