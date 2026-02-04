/**
 * AI Module Exports
 *
 * Centralized exports for AI-related utilities and configuration.
 *
 * @module lib/ai
 *
 * @remarks
 * This module exports:
 * - Prompt builders and utilities
 * - Provider configuration and factories
 * - Error classification and handling
 *
 * Note: Server actions are exported from lib/actions/ai.ts
 */

// ============================================================================
// Prompt Utilities
// ============================================================================

export {
  // Prompts
  SYSTEM_PROMPT,
  DEVELOPER_PROMPT,
  PROMPT_VERSION,

  // Builders
  buildUserPrompt,
  buildPrompts,

  // Utilities
  estimateTokens,
  isWithinTokenBudget,
  truncateMessage,
} from './prompts'

// ============================================================================
// Provider Configuration
// ============================================================================

export {
  // Types
  type ProviderType,
  type ProviderConfig,
  type AIErrorType,

  // Configuration
  DEFAULT_PROVIDER_CONFIG,
  MODELS,
  RATE_LIMITS,
  RETRY_CONFIG,

  // Factories
  createAnthropicProvider,
  getConfigModel,

  // Utilities
  calculateBackoffDelay,
  classifyError,
  getErrorMessage,
} from './providers'
