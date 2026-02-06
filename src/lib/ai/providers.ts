/**
 * AI Provider Abstraction
 *
 * Provider configuration and abstraction layer for LLM integration.
 * Supports multiple providers with Google Gemini as primary (free tier).
 *
 * @module lib/ai/providers
 *
 * @remarks
 * Provider Strategy:
 * - Primary: Google Gemini (free tier)
 * - Secondary: Anthropic (Claude)
 * - Uses Vercel AI SDK for unified interface
 *
 * Security Notes:
 * - API keys accessed via environment variables only
 * - No keys exposed to client
 * - All providers server-side only
 */

import { createGoogleGenerativeAI } from '@ai-sdk/google'

// ============================================================================
// Provider Types
// ============================================================================

/**
 * Supported AI provider types.
 */
export type ProviderType = 'google' | 'anthropic'

/**
 * Provider configuration options.
 */
export interface ProviderConfig {
  /** Provider type */
  type: ProviderType
  /** Model identifier */
  model: string
  /** Maximum tokens for response */
  maxTokens: number
  /** Temperature for generation (0-1) */
  temperature: number
}

// ============================================================================
// Default Configuration
// ============================================================================

/**
 * Default provider configuration.
 *
 * Uses Gemini 2.0 Flash for free-tier access with fast performance.
 */
export const DEFAULT_PROVIDER_CONFIG: ProviderConfig = {
  type: 'google',
  model: 'gemini-2.0-flash',
  maxTokens: 1024,
  temperature: 0.3, // Low temperature for deterministic config generation
} as const

/**
 * Model identifiers for different use cases.
 */
export const MODELS = {
  /** Fast, cost-effective model for simple requests */
  FAST: 'gemini-2.0-flash-lite',
  /** Balanced model for most use cases */
  BALANCED: 'gemini-2.0-flash',
  /** High-quality model for complex requests */
  QUALITY: 'gemini-2.0-flash',
} as const

// ============================================================================
// Provider Factory
// ============================================================================

/**
 * Creates a Google Gemini provider instance.
 *
 * Uses environment variable for API key.
 * Throws if API key is not configured.
 *
 * @returns Google AI provider instance
 * @throws Error if GOOGLE_GENERATIVE_AI_API_KEY is not set
 */
export function createGoogleProvider() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY

  if (!apiKey) {
    throw new Error(
      'GOOGLE_GENERATIVE_AI_API_KEY environment variable is not set. ' +
      'Get a free key from https://aistudio.google.com/apikey and add it to your .env.local file.'
    )
  }

  return createGoogleGenerativeAI({
    apiKey,
  })
}

/**
 * Gets the model instance for configuration generation.
 *
 * @param config - Provider configuration (optional)
 * @returns Configured model instance
 */
export function getConfigModel(config: Partial<ProviderConfig> = {}) {
  const { model } = { ...DEFAULT_PROVIDER_CONFIG, ...config }
  const google = createGoogleProvider()

  return google(model)
}

// ============================================================================
// Rate Limiting Configuration
// ============================================================================

/**
 * Rate limiting configuration for AI requests.
 */
export const RATE_LIMITS = {
  /** Maximum requests per minute per IP */
  REQUESTS_PER_MINUTE: 10,
  /** Maximum requests per hour per IP */
  REQUESTS_PER_HOUR: 100,
  /** Cooldown period in seconds after rate limit hit */
  COOLDOWN_SECONDS: 60,
} as const

// ============================================================================
// Retry Configuration
// ============================================================================

/**
 * Retry configuration for failed requests.
 */
export const RETRY_CONFIG = {
  /** Maximum number of retry attempts */
  MAX_RETRIES: 2,
  /** Initial delay in milliseconds */
  INITIAL_DELAY_MS: 1000,
  /** Multiplier for exponential backoff */
  BACKOFF_MULTIPLIER: 2,
  /** Maximum delay in milliseconds */
  MAX_DELAY_MS: 10000,
} as const

/**
 * Calculates delay for exponential backoff.
 *
 * @param attempt - Current attempt number (0-indexed)
 * @returns Delay in milliseconds
 */
export function calculateBackoffDelay(attempt: number): number {
  const delay = RETRY_CONFIG.INITIAL_DELAY_MS * Math.pow(RETRY_CONFIG.BACKOFF_MULTIPLIER, attempt)
  return Math.min(delay, RETRY_CONFIG.MAX_DELAY_MS)
}

// ============================================================================
// Error Classification
// ============================================================================

/**
 * AI error types for classification.
 */
export type AIErrorType =
  | 'RATE_LIMIT'
  | 'TIMEOUT'
  | 'INVALID_RESPONSE'
  | 'VALIDATION_FAILED'
  | 'PROVIDER_ERROR'
  | 'UNKNOWN'

/**
 * Classifies an error into an AI error type.
 *
 * @param error - Error to classify
 * @returns Classified error type
 */
export function classifyError(error: unknown): AIErrorType {
  if (!(error instanceof Error)) {
    return 'UNKNOWN'
  }

  const message = error.message.toLowerCase()

  if (message.includes('rate limit') || message.includes('429')) {
    return 'RATE_LIMIT'
  }

  if (message.includes('timeout') || message.includes('timed out')) {
    return 'TIMEOUT'
  }

  if (message.includes('invalid') || message.includes('parse')) {
    return 'INVALID_RESPONSE'
  }

  if (message.includes('validation')) {
    return 'VALIDATION_FAILED'
  }

  if (
    message.includes('api') ||
    message.includes('provider') ||
    message.includes('google') ||
    message.includes('gemini')
  ) {
    return 'PROVIDER_ERROR'
  }

  return 'UNKNOWN'
}

/**
 * Gets user-friendly error message for an error type.
 *
 * @param type - Error type
 * @returns User-friendly error message
 */
export function getErrorMessage(type: AIErrorType): string {
  switch (type) {
    case 'RATE_LIMIT':
      return 'Too many requests. Please wait a moment and try again.'
    case 'TIMEOUT':
      return 'Request timed out. Please try again.'
    case 'INVALID_RESPONSE':
      return 'Unable to process the response. Please try rephrasing your request.'
    case 'VALIDATION_FAILED':
      return 'Generated configuration was invalid. Please try again.'
    case 'PROVIDER_ERROR':
      return 'AI service is temporarily unavailable. Please try again later.'
    case 'UNKNOWN':
    default:
      return 'An unexpected error occurred. Please try again.'
  }
}
