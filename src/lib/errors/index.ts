/**
 * Error Handling Module Exports
 *
 * Centralized exports for error handling and recovery utilities.
 *
 * @module lib/errors
 */

// ============================================================================
// Error Types
// ============================================================================

export {
  // Error codes
  ERROR_CODES,
  type ErrorCode,

  // Severity
  ERROR_SEVERITY,
  type ErrorSeverity,

  // Recovery
  DEFAULT_RECOVERY,
  type RecoveryStrategy,

  // Context
  type ErrorContext,

  // Base class
  BaseError,

  // Specific errors
  NetworkError,
  ProviderError,
  ValidationError,
  StateCorruptionError,
  TimeoutError,
  RateLimitError,
  SecurityError,
  UnknownError,

  // Type guards
  isBaseError,
  isRetryable,
  isNetworkError,
  isProviderError,
  isValidationError,
  isTimeoutError,
  isRateLimitError,
  isSecurityError,
} from './types'

// ============================================================================
// Recovery
// ============================================================================

export {
  // Retry
  DEFAULT_RETRY_CONFIG,
  calculateRetryDelay,
  withRetry,
  type RetryConfig,
  type RetryResult,

  // Circuit breaker
  CircuitBreaker,
  circuitBreakerRegistry,
  DEFAULT_CIRCUIT_CONFIG,
  type CircuitState,
  type CircuitBreakerConfig,
  type CircuitStats,

  // Fallback
  withFallback,
  withCircuitBreaker,
  type FallbackProvider,

  // Rollback
  RollbackManager,
  configRollbackManager,
  type StateSnapshot,

  // Degradation
  degradationManager,
  type DegradationLevel,
  type DegradationState,

  // Recovery execution
  executeRecovery,
  type RecoveryResult,
} from './recovery'

// ============================================================================
// Handler
// ============================================================================

export {
  // Configuration
  DEFAULT_HANDLER_CONFIG,
  type ErrorHandlerConfig,

  // Main handler
  handleError,
  classifyError,
  type ErrorHandleResult,

  // Wrapped execution
  wrapAsync,
  type WrapOptions,
  type WrapResult,

  // Health monitoring
  getHealthStatus,
  recordValidation,
  recordStream,
  resetHealthCounters,
  type HealthStatus,

  // User messaging
  getUserMessage,
} from './handler'
