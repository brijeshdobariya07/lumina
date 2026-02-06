/**
 * AI Server Actions
 *
 * Secure, stateless server actions for AI-driven configuration generation.
 * Implements the core AI processing layer for Project Lumina.
 *
 * @module lib/actions/ai
 *
 * @remarks
 * Server Action Rules:
 * - All actions use "use server" directive
 * - All actions are stateless and idempotent
 * - All inputs are validated before processing
 * - All outputs are validated before returning
 * - API keys are never exposed to client
 *
 * Security Notes:
 * - Input sanitization prevents prompt injection
 * - Output validation ensures safe configuration
 * - Rate limiting prevents abuse
 * - Error messages hide internal details
 *
 * @example
 * // Generate configuration from natural language
 * const result = await generateConfiguration({
 *   message: 'Make it blue and metallic',
 *   currentConfig: existingConfig
 * });
 *
 * if (result.success) {
 *   applyConfig(result.config);
 * }
 */

'use server'

import { generateObject, streamObject } from 'ai'
import { z } from 'zod'
import {
  PartialConfigSchema,
  validateAIRequest,
  createErrorResponse,
  createSuccessResponse,
  type InferredAIResponse,
  type InferredAISuccessResponse,
  ChatMessageSchema,
  ConfigSchema,
  MaterialTypeSchema,
} from '@/lib/schemas'
import { HexColorSchema, UnitIntervalSchema } from '@/lib/schemas/common'
import { buildPrompts, truncateMessage, isWithinTokenBudget } from '@/lib/ai/prompts'
import {
  getConfigModel,
  RETRY_CONFIG,
  calculateBackoffDelay,
  classifyError,
  getErrorMessage,
  DEFAULT_PROVIDER_CONFIG,
} from '@/lib/ai/providers'
import type { ProductConfig, PartialProductConfig } from '@/types/config'
import { DEFAULT_CONFIG } from '@/types/config'

// ============================================================================
// Gemini-Compatible Schema
// ============================================================================

/**
 * Gemini-compatible schema for AI structured output.
 *
 * Gemini requires OBJECT types to have explicitly defined properties,
 * so z.record() (dynamic keys) is not supported. This schema replaces
 * the `options` field with an array of { key, enabled } objects.
 *
 * The AI output is then converted back to Record<string, boolean> format
 * via {@link convertGeminiOutput}.
 */
const GeminiOptionSchema = z.object({
  key: z.string().describe('Option name (e.g., engraving, giftWrap)'),
  enabled: z.boolean().describe('Whether this option is enabled'),
})

const GeminiPartialConfigSchema = z.object({
  color: HexColorSchema
    .describe('Product color as hex value (e.g., #FF5733)')
    .optional(),
  material: MaterialTypeSchema.optional(),
  roughness: UnitIntervalSchema
    .describe('Surface roughness from 0 (smooth/glossy) to 1 (rough/matte)')
    .optional(),
  metalness: UnitIntervalSchema
    .describe('Metallic appearance from 0 (non-metallic) to 1 (fully metallic)')
    .optional(),
  variant: z.string()
    .describe('Product variant identifier')
    .optional(),
  options: z.array(GeminiOptionSchema)
    .describe('Feature toggles as list of key-enabled pairs')
    .optional(),
}).describe('Partial product configuration for incremental updates')

/** Inferred type from Gemini schema */
type GeminiPartialConfig = z.infer<typeof GeminiPartialConfigSchema>

/**
 * Converts Gemini AI output (array-based options) to PartialProductConfig (record-based options).
 */
function convertGeminiOutput(data: GeminiPartialConfig): PartialProductConfig {
  const partial: PartialProductConfig = {}

  if (data.color !== undefined) partial.color = data.color
  if (data.material !== undefined) partial.material = data.material
  if (data.roughness !== undefined) partial.roughness = data.roughness
  if (data.metalness !== undefined) partial.metalness = data.metalness
  if (data.variant !== undefined) partial.variant = data.variant
  if (data.options !== undefined) {
    const optionsRecord: Record<string, boolean> = {}
    for (const opt of data.options) {
      optionsRecord[opt.key] = opt.enabled
    }
    partial.options = optionsRecord
  }

  return partial
}

// ============================================================================
// Types
// ============================================================================

/**
 * Input for configuration generation.
 */
export interface GenerateConfigInput {
  /** User's natural language message */
  message: string
  /** Current product configuration for context */
  currentConfig: ProductConfig
}

/**
 * Result of configuration generation.
 */
export type GenerateConfigResult = InferredAIResponse

/**
 * Streaming generation result.
 */
export interface StreamingConfigResult {
  /** Whether initial validation passed */
  success: boolean
  /** Stream of partial configurations (if success) */
  stream?: AsyncIterable<PartialProductConfig>
  /** Error message (if failed) */
  error?: string
}

// ============================================================================
// Input Validation
// ============================================================================

/**
 * Validates and sanitizes input for AI generation.
 *
 * @param input - Raw input to validate
 * @returns Validated input or error
 */
function validateInput(
  input: unknown
): { success: true; data: GenerateConfigInput } | { success: false; error: string } {
  // Validate structure
  const result = z.object({
    message: ChatMessageSchema,
    currentConfig: ConfigSchema,
  }).safeParse(input)

  if (!result.success) {
    const firstError = result.error.issues[0]
    const path = firstError?.path.join('.') || 'input'
    return {
      success: false,
      error: `Invalid ${path}: ${firstError?.message || 'validation failed'}`,
    }
  }

  return { success: true, data: result.data as GenerateConfigInput }
}

/**
 * Sanitizes user message to prevent prompt injection.
 *
 * @param message - Raw user message
 * @returns Sanitized message
 */
function sanitizeMessage(message: string): string {
  // Remove potential prompt injection attempts
  let sanitized = message
    // Remove markdown code blocks that might confuse the model
    .replace(/```[\s\S]*?```/g, '')
    // Remove potential system prompt overrides
    .replace(/system\s*:/gi, '')
    .replace(/assistant\s*:/gi, '')
    .replace(/user\s*:/gi, '')
    // Remove XML-like tags that might be interpreted as instructions
    .replace(/<[^>]+>/g, '')
    // Trim and normalize whitespace
    .trim()
    .replace(/\s+/g, ' ')

  // Truncate if too long
  sanitized = truncateMessage(sanitized, 1000)

  return sanitized
}

// ============================================================================
// Core Generation Logic
// ============================================================================

/**
 * Generates configuration from natural language (non-streaming).
 *
 * Primary server action for AI-driven configuration updates.
 * Validates input, calls LLM, validates output, returns typed result.
 *
 * @param input - Generation input with message and current config
 * @returns Success response with config or error response
 *
 * @example
 * const result = await generateConfiguration({
 *   message: 'Make it red and glossy',
 *   currentConfig: { color: '#3B82F6', material: 'plastic', ... }
 * });
 */
export async function generateConfiguration(
  input: GenerateConfigInput
): Promise<GenerateConfigResult> {
  // Validate input
  const validatedInput = validateInput(input)
  if (!validatedInput.success) {
    return createErrorResponse('VALIDATION_FAILED', validatedInput.error)
  }

  const { message, currentConfig } = validatedInput.data

  // Sanitize message
  const sanitizedMessage = sanitizeMessage(message)
  if (!sanitizedMessage) {
    return createErrorResponse('VALIDATION_FAILED', 'Message cannot be empty after sanitization')
  }

  // Build prompts
  const prompts = buildPrompts(sanitizedMessage, currentConfig)

  // Check token budget
  if (!isWithinTokenBudget(prompts)) {
    return createErrorResponse('VALIDATION_FAILED', 'Request too large. Please shorten your message.')
  }

  // Attempt generation with retries
  let lastError: unknown
  for (let attempt = 0; attempt <= RETRY_CONFIG.MAX_RETRIES; attempt++) {
    try {
      const result = await generateObjectWithTimeout(prompts)
      return result
    } catch (error) {
      lastError = error
      const errorType = classifyError(error)

      // Don't retry validation errors
      if (errorType === 'VALIDATION_FAILED' || errorType === 'INVALID_RESPONSE') {
        return createErrorResponse(errorType, getErrorMessage(errorType))
      }

      // Don't retry on last attempt
      if (attempt < RETRY_CONFIG.MAX_RETRIES) {
        const delay = calculateBackoffDelay(attempt)
        await sleep(delay)
      }
    }
  }

  // All retries exhausted
  const errorType = classifyError(lastError)
  const errorMessage = getErrorMessage(errorType)

  // Log error in development
  if (process.env.NODE_ENV === 'development') {
    console.error('[AI Generation Failed]', lastError)
  }

  return createErrorResponse(errorType, errorMessage)
}

/**
 * Generates configuration object with timeout.
 *
 * @param prompts - Prompt set
 * @returns Success response with generated config
 */
async function generateObjectWithTimeout(
  prompts: { system: string; developer: string; user: string }
): Promise<InferredAISuccessResponse> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000) // 30s timeout

  try {
    const model = getConfigModel()

    const { object } = await generateObject({
      model,
      schema: GeminiPartialConfigSchema,
      system: prompts.system,
      prompt: `${prompts.developer}\n\n${prompts.user}`,
      temperature: DEFAULT_PROVIDER_CONFIG.temperature,
      abortSignal: controller.signal,
    })

    // Convert Gemini output format to PartialProductConfig
    const config = convertGeminiOutput(object)

    // Validate against canonical schema
    const validated = PartialConfigSchema.safeParse(config)
    if (!validated.success) {
      throw new Error('Generated configuration failed validation')
    }

    return createSuccessResponse(config, {
      confidence: 'high',
    }) as InferredAISuccessResponse
  } finally {
    clearTimeout(timeoutId)
  }
}


// ============================================================================
// Streaming Generation
// ============================================================================

/**
 * Generates configuration with streaming updates.
 *
 * Returns a stream of partial configurations as they are generated.
 * Useful for real-time UI updates during generation.
 *
 * @param input - Generation input with message and current config
 * @returns Streaming result with async iterable
 *
 * @example
 * const result = await generateConfigurationStream({
 *   message: 'Make it look premium',
 *   currentConfig: existingConfig
 * });
 *
 * if (result.success && result.stream) {
 *   for await (const partial of result.stream) {
 *     updateUI(partial);
 *   }
 * }
 */
export async function generateConfigurationStream(
  input: GenerateConfigInput
): Promise<StreamingConfigResult> {
  // Validate input
  const validatedInput = validateInput(input)
  if (!validatedInput.success) {
    return { success: false, error: validatedInput.error }
  }

  const { message, currentConfig } = validatedInput.data

  // Sanitize message
  const sanitizedMessage = sanitizeMessage(message)
  if (!sanitizedMessage) {
    return { success: false, error: 'Message cannot be empty after sanitization' }
  }

  // Build prompts
  const prompts = buildPrompts(sanitizedMessage, currentConfig)

  // Check token budget
  if (!isWithinTokenBudget(prompts)) {
    return { success: false, error: 'Request too large. Please shorten your message.' }
  }

  try {
    const model = getConfigModel()

    const { partialObjectStream } = streamObject({
      model,
      schema: GeminiPartialConfigSchema,
      system: prompts.system,
      prompt: `${prompts.developer}\n\n${prompts.user}`,
      temperature: DEFAULT_PROVIDER_CONFIG.temperature,
    })

    // Transform stream to clean partial configs (Gemini format → standard format)
    const stream = transformGeminiStream(partialObjectStream as AsyncIterable<unknown>)

    return { success: true, stream }
  } catch (error) {
    const errorType = classifyError(error)
    const errorMessage = getErrorMessage(errorType)

    if (process.env.NODE_ENV === 'development') {
      console.error('[AI Streaming Failed]', error)
    }

    return { success: false, error: errorMessage }
  }
}

/**
 * Transforms the Gemini partial object stream to clean partial configs.
 *
 * During streaming, partial objects are incrementally built by the AI SDK.
 * Fields may be incomplete (e.g., color "#F" instead of "#FF5733"), so we
 * extract only fully valid fields rather than rejecting the entire partial.
 *
 * @param stream - Raw partial object stream from Gemini
 * @returns Transformed stream of partial configs
 */
async function* transformGeminiStream(
  stream: AsyncIterable<unknown>
): AsyncIterable<PartialProductConfig> {
  for await (const partial of stream) {
    if (partial === null || partial === undefined || typeof partial !== 'object') {
      continue
    }

    const raw = partial as Record<string, unknown>
    const config: PartialProductConfig = {}
    let hasAnyField = false

    // Extract color only if it's a complete valid hex color
    if (typeof raw.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(raw.color)) {
      config.color = raw.color
      hasAnyField = true
    }

    // Extract material if valid
    if (typeof raw.material === 'string') {
      const materialResult = MaterialTypeSchema.safeParse(raw.material)
      if (materialResult.success) {
        config.material = materialResult.data
        hasAnyField = true
      }
    }

    // Extract roughness if valid number in range
    if (typeof raw.roughness === 'number' && raw.roughness >= 0 && raw.roughness <= 1) {
      config.roughness = raw.roughness
      hasAnyField = true
    }

    // Extract metalness if valid number in range
    if (typeof raw.metalness === 'number' && raw.metalness >= 0 && raw.metalness <= 1) {
      config.metalness = raw.metalness
      hasAnyField = true
    }

    // Extract variant if valid string
    if (typeof raw.variant === 'string' && raw.variant.length > 0) {
      config.variant = raw.variant
      hasAnyField = true
    }

    // Extract options (array-based Gemini format → record)
    if (Array.isArray(raw.options) && raw.options.length > 0) {
      const optionsRecord: Record<string, boolean> = {}
      let hasValidOption = false
      for (const opt of raw.options) {
        if (
          opt !== null &&
          typeof opt === 'object' &&
          typeof (opt as Record<string, unknown>).key === 'string' &&
          typeof (opt as Record<string, unknown>).enabled === 'boolean'
        ) {
          optionsRecord[(opt as Record<string, unknown>).key as string] =
            (opt as Record<string, unknown>).enabled as boolean
          hasValidOption = true
        }
      }
      if (hasValidOption) {
        config.options = optionsRecord
        hasAnyField = true
      }
    }

    if (hasAnyField) {
      yield config
    }
  }
}

// ============================================================================
// Simplified Actions
// ============================================================================

/**
 * Simple configuration generation with defaults.
 *
 * Convenience wrapper that uses DEFAULT_CONFIG as base.
 *
 * @param message - Natural language message
 * @returns Generation result
 */
export async function generateFromMessage(
  message: string
): Promise<GenerateConfigResult> {
  return generateConfiguration({
    message,
    currentConfig: DEFAULT_CONFIG,
  })
}

/**
 * Validates an AI request without generating.
 *
 * Useful for pre-flight validation before showing loading states.
 *
 * @param input - Input to validate
 * @returns Validation result
 */
export async function validateAIInput(
  input: unknown
): Promise<{ valid: boolean; error?: string }> {
  const result = validateAIRequest(input)

  if (result.success) {
    return { valid: true }
  }

  return { valid: false, error: result.error }
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Sleep utility for retry delays.
 *
 * @param ms - Milliseconds to sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
