/**
 * AI Server Actions
 *
 * Secure, stateless server actions for AI-driven configuration generation.
 * Uses generateText with JSON parsing for maximum provider compatibility.
 *
 * @module lib/actions/ai
 */

'use server'

import { generateText } from 'ai'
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
} from '@/lib/schemas'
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
// JSON Extraction
// ============================================================================

/**
 * Suffix appended to prompts instructing the model to respond in JSON only.
 */
const JSON_INSTRUCTION = `

IMPORTANT: Respond with ONLY a valid JSON object. No markdown, no code fences, no explanation.
The JSON object should contain only the fields you want to change.
Valid fields: color (hex like "#FF5733"), material ("plastic"|"metal"|"wood"|"fabric"|"glass"|"ceramic"), roughness (0-1), metalness (0-1), variant (string), options (object with boolean values).
Example: {"color":"#FF0000","material":"metal","metalness":1,"roughness":0.2}`

/**
 * Extracts a JSON object from text that may contain markdown fences or extra text.
 */
function extractJSON(text: string): unknown {
  // Try to extract from code fences first
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (fenceMatch?.[1]) {
    try {
      return JSON.parse(fenceMatch[1].trim())
    } catch {
      // Continue to other strategies
    }
  }

  // Try to find a JSON object directly
  const objectMatch = text.match(/\{[\s\S]*\}/)
  if (objectMatch?.[0]) {
    try {
      return JSON.parse(objectMatch[0])
    } catch {
      // Continue
    }
  }

  // Try the entire text as JSON
  try {
    return JSON.parse(text.trim())
  } catch {
    return null
  }
}

// ============================================================================
// Input Validation
// ============================================================================

/**
 * Validates and sanitizes input for AI generation.
 */
function validateInput(
  input: unknown
): { success: true; data: GenerateConfigInput } | { success: false; error: string } {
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
 */
function sanitizeMessage(message: string): string {
  let sanitized = message
    .replace(/```[\s\S]*?```/g, '')
    .replace(/system\s*:/gi, '')
    .replace(/assistant\s*:/gi, '')
    .replace(/user\s*:/gi, '')
    .replace(/<[^>]+>/g, '')
    .trim()
    .replace(/\s+/g, ' ')

  sanitized = truncateMessage(sanitized, 1000)

  return sanitized
}

// ============================================================================
// Core Generation Logic
// ============================================================================

/**
 * Generates configuration from natural language (non-streaming).
 */
export async function generateConfiguration(
  input: GenerateConfigInput
): Promise<GenerateConfigResult> {
  const validatedInput = validateInput(input)
  if (!validatedInput.success) {
    return createErrorResponse('VALIDATION_FAILED', validatedInput.error)
  }

  const { message, currentConfig } = validatedInput.data

  const sanitizedMessage = sanitizeMessage(message)
  if (!sanitizedMessage) {
    return createErrorResponse('VALIDATION_FAILED', 'Message cannot be empty after sanitization')
  }

  const prompts = buildPrompts(sanitizedMessage, currentConfig)

  if (!isWithinTokenBudget(prompts)) {
    return createErrorResponse('VALIDATION_FAILED', 'Request too large. Please shorten your message.')
  }

  let lastError: unknown
  for (let attempt = 0; attempt <= RETRY_CONFIG.MAX_RETRIES; attempt++) {
    try {
      const result = await generateWithTimeout(prompts)
      return result
    } catch (error) {
      lastError = error
      const errorType = classifyError(error)

      if (errorType === 'VALIDATION_FAILED' || errorType === 'INVALID_RESPONSE') {
        return createErrorResponse(errorType, getErrorMessage(errorType))
      }

      if (attempt < RETRY_CONFIG.MAX_RETRIES) {
        const delay = calculateBackoffDelay(attempt)
        await sleep(delay)
      }
    }
  }

  const errorType = classifyError(lastError)
  const errorMessage = getErrorMessage(errorType)

  if (process.env.NODE_ENV === 'development') {
    console.error('[AI Generation Failed]', lastError)
  }

  return createErrorResponse(errorType, errorMessage)
}

/**
 * Generates configuration using generateText + JSON parsing.
 */
async function generateWithTimeout(
  prompts: { system: string; developer: string; user: string }
): Promise<InferredAISuccessResponse> {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000)

  try {
    const model = getConfigModel()

    const { text } = await generateText({
      model,
      system: prompts.system + JSON_INSTRUCTION,
      prompt: `${prompts.developer}\n\n${prompts.user}`,
      temperature: DEFAULT_PROVIDER_CONFIG.temperature,
      abortSignal: controller.signal,
    })

    const parsed = extractJSON(text)
    if (!parsed) {
      throw new Error('Failed to parse AI response as JSON')
    }

    const validated = PartialConfigSchema.safeParse(parsed)
    if (!validated.success) {
      throw new Error('Generated configuration failed validation')
    }

    return createSuccessResponse(validated.data as PartialProductConfig, {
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
 * Uses generateText (non-streaming) internally since Groq/Llama models
 * don't support json_schema mode for streamObject. The result is delivered
 * as a single partial config update.
 */
export async function generateConfigurationStream(
  input: GenerateConfigInput
): Promise<StreamingConfigResult> {
  const validatedInput = validateInput(input)
  if (!validatedInput.success) {
    return { success: false, error: validatedInput.error }
  }

  const { message, currentConfig } = validatedInput.data

  const sanitizedMessage = sanitizeMessage(message)
  if (!sanitizedMessage) {
    return { success: false, error: 'Message cannot be empty after sanitization' }
  }

  const prompts = buildPrompts(sanitizedMessage, currentConfig)

  if (!isWithinTokenBudget(prompts)) {
    return { success: false, error: 'Request too large. Please shorten your message.' }
  }

  try {
    const model = getConfigModel()

    const { text } = await generateText({
      model,
      system: prompts.system + JSON_INSTRUCTION,
      prompt: `${prompts.developer}\n\n${prompts.user}`,
      temperature: DEFAULT_PROVIDER_CONFIG.temperature,
    })

    const parsed = extractJSON(text)
    if (!parsed) {
      return { success: false, error: 'Failed to parse AI response' }
    }

    const validated = PartialConfigSchema.safeParse(parsed)
    if (!validated.success) {
      return { success: false, error: 'Generated configuration was invalid' }
    }

    const config = validated.data as PartialProductConfig

    // Wrap result as a single-item async iterable for compatibility
    // with the existing stream consumer (StreamManager)
    async function* singleResultStream(): AsyncIterable<PartialProductConfig> {
      yield config
    }

    return { success: true, stream: singleResultStream() }
  } catch (error) {
    const errorType = classifyError(error)
    const errorMessage = getErrorMessage(errorType)

    if (process.env.NODE_ENV === 'development') {
      console.error('[AI Generation Failed]', error)
    }

    return { success: false, error: errorMessage }
  }
}

// ============================================================================
// Simplified Actions
// ============================================================================

/**
 * Simple configuration generation with defaults.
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
