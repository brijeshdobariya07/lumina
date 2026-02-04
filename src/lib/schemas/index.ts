/**
 * Zod Schema Module Exports
 *
 * Centralized exports for all validation schemas.
 *
 * @module lib/schemas
 *
 * @remarks
 * Schema Categories:
 * - Configuration: Product config validation
 * - AI Response: AI output validation
 * - Common: Shared utilities and base schemas
 *
 * @example
 * import { ConfigSchema, PartialConfigSchema, AIResponseSchema } from '@/lib/schemas';
 */

// ============================================================================
// Configuration Schemas
// ============================================================================

export {
  // Core schemas
  ConfigSchema,
  PartialConfigSchema,
  DeepPartialConfigSchema,
  MaterialTypeSchema,
  OptionsSchema,

  // Query parameter schemas
  ConfigQuerySchema,
  ColorQuerySchema,
  MaterialQuerySchema,
  NumericQuerySchema,
  BooleanQuerySchema,

  // Validation helpers
  validateConfig,
  validatePartialConfig,
  parseConfigOrDefault,
  mergeWithDefaults,
  validateAndMerge,

  // Type exports
  type InferredConfig,
  type InferredPartialConfig,
  type InferredConfigQuery,
} from './config'

// ============================================================================
// AI Response Schemas
// ============================================================================

export {
  // Core AI schemas
  AIConfigResponseSchema,
  AIConfigRequestSchema,
  AIResponseSchema,
  AISuccessResponseSchema,
  AIErrorResponseSchema,
  AIStreamingChunkSchema,
  AIStreamingResultSchema,
  AIPromptSchema,

  // Supporting schemas
  ConfidenceLevelSchema,
  AIWarningSchema,
  AIErrorCodeSchema,

  // Validation helpers
  validateAIResponse,
  validateAIRequest,
  extractConfigFromResponse,
  createErrorResponse,
  createSuccessResponse,

  // Type exports
  type InferredAIConfigResponse,
  type InferredAIConfigRequest,
  type InferredAIResponse,
  type InferredAIErrorResponse,
  type InferredAISuccessResponse,
  type InferredConfidenceLevel,
  type InferredAIWarning,
  type InferredAIErrorCode,
} from './ai-response'

// ============================================================================
// Common Utilities
// ============================================================================

export {
  // Base schemas
  HexColorSchema,
  StrictHexColorSchema,
  UnitIntervalSchema,
  ClampedUnitIntervalSchema,
  SafeIdentifierSchema,
  ChatMessageSchema,
  PromptSchema,

  // Constants
  INPUT_LIMITS,
  PATTERNS,

  // Normalization utilities
  normalizeHexColor,
  clamp,
  removeControlChars,

  // Error formatting
  formatValidationErrors,
  getFirstErrorMessage,
  validateSafe,

  // Type guards
  isValidHexColor,
  isUnitInterval,

  // Type exports
  type FormattedValidationError,
} from './common'
