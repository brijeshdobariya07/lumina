/**
 * Error Type Definitions
 *
 * Centralized error taxonomy for Project Lumina.
 * All application errors extend BaseError for consistent handling.
 *
 * @module lib/errors/types
 *
 * @remarks
 * Error Categories:
 * 1. Network - Connection, DNS, SSL issues
 * 2. Provider - AI provider failures
 * 3. Validation - Schema/rule violations
 * 4. StateCorruption - Invalid state detected
 * 5. Timeout - Operation exceeded time limit
 * 6. RateLimit - Too many requests
 * 7. Security - Security violations
 * 8. Unknown - Unclassified errors
 *
 * @example
 * throw new NetworkError('Failed to reach API', { endpoint: '/api/ai' });
 */

// ============================================================================
// Error Codes
// ============================================================================

/**
 * All possible error codes in the system.
 */
export const ERROR_CODES = {
  // Network errors
  NETWORK_UNAVAILABLE: 'NETWORK_UNAVAILABLE',
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NETWORK_DNS: 'NETWORK_DNS',
  NETWORK_SSL: 'NETWORK_SSL',

  // Provider errors
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  PROVIDER_RESPONSE_INVALID: 'PROVIDER_RESPONSE_INVALID',
  PROVIDER_QUOTA_EXCEEDED: 'PROVIDER_QUOTA_EXCEEDED',
  PROVIDER_MODEL_ERROR: 'PROVIDER_MODEL_ERROR',

  // Validation errors
  VALIDATION_SCHEMA: 'VALIDATION_SCHEMA',
  VALIDATION_BUSINESS_RULE: 'VALIDATION_BUSINESS_RULE',
  VALIDATION_INPUT: 'VALIDATION_INPUT',
  VALIDATION_OUTPUT: 'VALIDATION_OUTPUT',

  // State errors
  STATE_CORRUPTED: 'STATE_CORRUPTED',
  STATE_INCONSISTENT: 'STATE_INCONSISTENT',
  STATE_MISSING: 'STATE_MISSING',

  // Timeout errors
  TIMEOUT_OPERATION: 'TIMEOUT_OPERATION',
  TIMEOUT_STREAM: 'TIMEOUT_STREAM',
  TIMEOUT_REQUEST: 'TIMEOUT_REQUEST',

  // Rate limit errors
  RATE_LIMIT_USER: 'RATE_LIMIT_USER',
  RATE_LIMIT_PROVIDER: 'RATE_LIMIT_PROVIDER',
  RATE_LIMIT_GLOBAL: 'RATE_LIMIT_GLOBAL',

  // Security errors
  SECURITY_INJECTION: 'SECURITY_INJECTION',
  SECURITY_UNAUTHORIZED: 'SECURITY_UNAUTHORIZED',
  SECURITY_FORBIDDEN: 'SECURITY_FORBIDDEN',

  // Unknown
  UNKNOWN: 'UNKNOWN',
} as const

export type ErrorCode = typeof ERROR_CODES[keyof typeof ERROR_CODES]

// ============================================================================
// Error Severity
// ============================================================================

/**
 * Error severity levels for prioritization.
 */
export type ErrorSeverity = 'critical' | 'high' | 'medium' | 'low'

/**
 * Maps error codes to severity levels.
 */
export const ERROR_SEVERITY: Record<ErrorCode, ErrorSeverity> = {
  // Network - medium (retryable)
  [ERROR_CODES.NETWORK_UNAVAILABLE]: 'medium',
  [ERROR_CODES.NETWORK_TIMEOUT]: 'medium',
  [ERROR_CODES.NETWORK_DNS]: 'high',
  [ERROR_CODES.NETWORK_SSL]: 'high',

  // Provider - medium to high
  [ERROR_CODES.PROVIDER_UNAVAILABLE]: 'medium',
  [ERROR_CODES.PROVIDER_RESPONSE_INVALID]: 'medium',
  [ERROR_CODES.PROVIDER_QUOTA_EXCEEDED]: 'high',
  [ERROR_CODES.PROVIDER_MODEL_ERROR]: 'medium',

  // Validation - low to medium
  [ERROR_CODES.VALIDATION_SCHEMA]: 'low',
  [ERROR_CODES.VALIDATION_BUSINESS_RULE]: 'low',
  [ERROR_CODES.VALIDATION_INPUT]: 'low',
  [ERROR_CODES.VALIDATION_OUTPUT]: 'medium',

  // State - high to critical
  [ERROR_CODES.STATE_CORRUPTED]: 'critical',
  [ERROR_CODES.STATE_INCONSISTENT]: 'high',
  [ERROR_CODES.STATE_MISSING]: 'medium',

  // Timeout - medium
  [ERROR_CODES.TIMEOUT_OPERATION]: 'medium',
  [ERROR_CODES.TIMEOUT_STREAM]: 'medium',
  [ERROR_CODES.TIMEOUT_REQUEST]: 'medium',

  // Rate limit - medium
  [ERROR_CODES.RATE_LIMIT_USER]: 'medium',
  [ERROR_CODES.RATE_LIMIT_PROVIDER]: 'medium',
  [ERROR_CODES.RATE_LIMIT_GLOBAL]: 'high',

  // Security - critical
  [ERROR_CODES.SECURITY_INJECTION]: 'critical',
  [ERROR_CODES.SECURITY_UNAUTHORIZED]: 'high',
  [ERROR_CODES.SECURITY_FORBIDDEN]: 'high',

  // Unknown - medium
  [ERROR_CODES.UNKNOWN]: 'medium',
}

// ============================================================================
// Recovery Strategy
// ============================================================================

/**
 * Recovery strategy types.
 */
export type RecoveryStrategy =
  | 'retry' // Automatic retry with backoff
  | 'fallback' // Use fallback value/provider
  | 'rollback' // Restore previous state
  | 'degrade' // Reduce functionality
  | 'stop' // Terminate and require user action

/**
 * Maps error codes to default recovery strategies.
 */
export const DEFAULT_RECOVERY: Record<ErrorCode, RecoveryStrategy> = {
  // Network - retry
  [ERROR_CODES.NETWORK_UNAVAILABLE]: 'retry',
  [ERROR_CODES.NETWORK_TIMEOUT]: 'retry',
  [ERROR_CODES.NETWORK_DNS]: 'stop',
  [ERROR_CODES.NETWORK_SSL]: 'stop',

  // Provider - retry or fallback
  [ERROR_CODES.PROVIDER_UNAVAILABLE]: 'retry',
  [ERROR_CODES.PROVIDER_RESPONSE_INVALID]: 'fallback',
  [ERROR_CODES.PROVIDER_QUOTA_EXCEEDED]: 'degrade',
  [ERROR_CODES.PROVIDER_MODEL_ERROR]: 'retry',

  // Validation - rollback
  [ERROR_CODES.VALIDATION_SCHEMA]: 'rollback',
  [ERROR_CODES.VALIDATION_BUSINESS_RULE]: 'rollback',
  [ERROR_CODES.VALIDATION_INPUT]: 'rollback',
  [ERROR_CODES.VALIDATION_OUTPUT]: 'rollback',

  // State - rollback or stop
  [ERROR_CODES.STATE_CORRUPTED]: 'stop',
  [ERROR_CODES.STATE_INCONSISTENT]: 'rollback',
  [ERROR_CODES.STATE_MISSING]: 'fallback',

  // Timeout - retry
  [ERROR_CODES.TIMEOUT_OPERATION]: 'retry',
  [ERROR_CODES.TIMEOUT_STREAM]: 'retry',
  [ERROR_CODES.TIMEOUT_REQUEST]: 'retry',

  // Rate limit - degrade
  [ERROR_CODES.RATE_LIMIT_USER]: 'degrade',
  [ERROR_CODES.RATE_LIMIT_PROVIDER]: 'degrade',
  [ERROR_CODES.RATE_LIMIT_GLOBAL]: 'stop',

  // Security - stop
  [ERROR_CODES.SECURITY_INJECTION]: 'stop',
  [ERROR_CODES.SECURITY_UNAUTHORIZED]: 'stop',
  [ERROR_CODES.SECURITY_FORBIDDEN]: 'stop',

  // Unknown - rollback
  [ERROR_CODES.UNKNOWN]: 'rollback',
}

// ============================================================================
// Error Context
// ============================================================================

/**
 * Context attached to errors for debugging.
 */
export interface ErrorContext {
  /** Timestamp when error occurred */
  timestamp: number
  /** Component or module where error originated */
  source?: string
  /** Operation being performed */
  operation?: string
  /** User-provided input (sanitized) */
  input?: unknown
  /** Additional metadata */
  metadata?: Record<string, unknown>
  /** Previous error in chain */
  cause?: Error
  /** Retry attempt number */
  attempt?: number
  /** Request/correlation ID */
  requestId?: string
}

// ============================================================================
// Base Error
// ============================================================================

/**
 * Base error class for all Project Lumina errors.
 *
 * Provides consistent structure, context, and recovery information.
 *
 * @example
 * class CustomError extends BaseError {
 *   constructor(message: string, context?: Partial<ErrorContext>) {
 *     super('CUSTOM_CODE', message, context);
 *   }
 * }
 */
export class BaseError extends Error {
  /** Error code for programmatic handling */
  readonly code: ErrorCode
  /** Severity level */
  readonly severity: ErrorSeverity
  /** Default recovery strategy */
  readonly recovery: RecoveryStrategy
  /** Error context */
  readonly context: ErrorContext
  /** Whether error is retryable */
  readonly retryable: boolean
  /** User-safe message */
  readonly userMessage: string

  constructor(
    code: ErrorCode,
    message: string,
    context?: Partial<ErrorContext>,
    userMessage?: string
  ) {
    super(message)
    this.name = this.constructor.name
    this.code = code
    this.severity = ERROR_SEVERITY[code]
    this.recovery = DEFAULT_RECOVERY[code]
    this.retryable = this.recovery === 'retry'
    this.userMessage = userMessage ?? this.getDefaultUserMessage()
    this.context = {
      timestamp: Date.now(),
      ...context,
    }

    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor)
    }
  }

  /**
   * Gets default user-friendly message based on error code.
   */
  private getDefaultUserMessage(): string {
    switch (this.code) {
      case ERROR_CODES.NETWORK_UNAVAILABLE:
      case ERROR_CODES.NETWORK_TIMEOUT:
        return 'Connection issue. Please check your internet and try again.'
      case ERROR_CODES.PROVIDER_UNAVAILABLE:
      case ERROR_CODES.PROVIDER_MODEL_ERROR:
        return 'AI service is temporarily unavailable. Please try again.'
      case ERROR_CODES.PROVIDER_QUOTA_EXCEEDED:
        return 'Service limit reached. Please try again later.'
      case ERROR_CODES.VALIDATION_INPUT:
        return 'Invalid input. Please check your message and try again.'
      case ERROR_CODES.RATE_LIMIT_USER:
      case ERROR_CODES.RATE_LIMIT_PROVIDER:
        return 'Too many requests. Please wait a moment and try again.'
      case ERROR_CODES.TIMEOUT_OPERATION:
      case ERROR_CODES.TIMEOUT_REQUEST:
        return 'Request timed out. Please try again.'
      case ERROR_CODES.SECURITY_INJECTION:
      case ERROR_CODES.SECURITY_FORBIDDEN:
        return 'Invalid request detected.'
      default:
        return 'Something went wrong. Please try again.'
    }
  }

  /**
   * Converts error to plain object for serialization.
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      userMessage: this.userMessage,
      severity: this.severity,
      recovery: this.recovery,
      retryable: this.retryable,
      context: {
        ...this.context,
        // Don't serialize cause to avoid circular references
        cause: this.context.cause?.message,
      },
    }
  }

  /**
   * Creates a new error with additional context.
   */
  withContext(additionalContext: Partial<ErrorContext>): this {
    const Constructor = this.constructor as new (
      code: ErrorCode,
      message: string,
      context?: Partial<ErrorContext>,
      userMessage?: string
    ) => this

    return new Constructor(
      this.code,
      this.message,
      { ...this.context, ...additionalContext },
      this.userMessage
    )
  }
}

// ============================================================================
// Specific Error Classes
// ============================================================================

/**
 * Network-related errors (connection, DNS, SSL).
 */
export class NetworkError extends BaseError {
  constructor(
    message: string,
    context?: Partial<ErrorContext>,
    code: ErrorCode = ERROR_CODES.NETWORK_UNAVAILABLE
  ) {
    super(code, message, context)
  }

  static timeout(message: string, context?: Partial<ErrorContext>): NetworkError {
    return new NetworkError(message, context, ERROR_CODES.NETWORK_TIMEOUT)
  }

  static dns(message: string, context?: Partial<ErrorContext>): NetworkError {
    return new NetworkError(message, context, ERROR_CODES.NETWORK_DNS)
  }

  static ssl(message: string, context?: Partial<ErrorContext>): NetworkError {
    return new NetworkError(message, context, ERROR_CODES.NETWORK_SSL)
  }
}

/**
 * AI provider errors (unavailable, invalid response, quota).
 */
export class ProviderError extends BaseError {
  /** Provider name (e.g., 'anthropic', 'openai') */
  readonly provider: string | undefined

  constructor(
    message: string,
    context?: Partial<ErrorContext> & { provider?: string },
    code: ErrorCode = ERROR_CODES.PROVIDER_UNAVAILABLE
  ) {
    super(code, message, context)
    this.provider = context?.provider
  }

  static unavailable(provider: string, context?: Partial<ErrorContext>): ProviderError {
    return new ProviderError(
      `Provider ${provider} is unavailable`,
      { ...context, provider },
      ERROR_CODES.PROVIDER_UNAVAILABLE
    )
  }

  static invalidResponse(provider: string, context?: Partial<ErrorContext>): ProviderError {
    return new ProviderError(
      `Invalid response from ${provider}`,
      { ...context, provider },
      ERROR_CODES.PROVIDER_RESPONSE_INVALID
    )
  }

  static quotaExceeded(provider: string, context?: Partial<ErrorContext>): ProviderError {
    return new ProviderError(
      `Quota exceeded for ${provider}`,
      { ...context, provider },
      ERROR_CODES.PROVIDER_QUOTA_EXCEEDED
    )
  }
}

/**
 * Validation errors (schema, business rules, input/output).
 */
export class ValidationError extends BaseError {
  /** Fields that failed validation */
  readonly fields: string[] | undefined

  constructor(
    message: string,
    context?: Partial<ErrorContext> & { fields?: string[] },
    code: ErrorCode = ERROR_CODES.VALIDATION_SCHEMA
  ) {
    super(code, message, context)
    this.fields = context?.fields
  }

  static schema(fields: string[], message?: string): ValidationError {
    return new ValidationError(
      message ?? `Schema validation failed for: ${fields.join(', ')}`,
      { fields },
      ERROR_CODES.VALIDATION_SCHEMA
    )
  }

  static businessRule(rule: string, context?: Partial<ErrorContext>): ValidationError {
    return new ValidationError(
      `Business rule violation: ${rule}`,
      context,
      ERROR_CODES.VALIDATION_BUSINESS_RULE
    )
  }

  static input(message: string, context?: Partial<ErrorContext>): ValidationError {
    return new ValidationError(message, context, ERROR_CODES.VALIDATION_INPUT)
  }

  static output(message: string, context?: Partial<ErrorContext>): ValidationError {
    return new ValidationError(message, context, ERROR_CODES.VALIDATION_OUTPUT)
  }
}

/**
 * State corruption errors (corrupted, inconsistent, missing).
 */
export class StateCorruptionError extends BaseError {
  /** Affected state key */
  readonly stateKey: string | undefined

  constructor(
    message: string,
    context?: Partial<ErrorContext> & { stateKey?: string },
    code: ErrorCode = ERROR_CODES.STATE_CORRUPTED
  ) {
    super(code, message, context)
    this.stateKey = context?.stateKey
  }

  static corrupted(stateKey: string, context?: Partial<ErrorContext>): StateCorruptionError {
    return new StateCorruptionError(
      `State corruption detected in: ${stateKey}`,
      { ...context, stateKey },
      ERROR_CODES.STATE_CORRUPTED
    )
  }

  static inconsistent(stateKey: string, context?: Partial<ErrorContext>): StateCorruptionError {
    return new StateCorruptionError(
      `State inconsistency in: ${stateKey}`,
      { ...context, stateKey },
      ERROR_CODES.STATE_INCONSISTENT
    )
  }

  static missing(stateKey: string, context?: Partial<ErrorContext>): StateCorruptionError {
    return new StateCorruptionError(
      `Required state missing: ${stateKey}`,
      { ...context, stateKey },
      ERROR_CODES.STATE_MISSING
    )
  }
}

/**
 * Timeout errors (operation, stream, request).
 */
export class TimeoutError extends BaseError {
  /** Timeout duration in ms */
  readonly timeoutMs: number | undefined

  constructor(
    message: string,
    context?: Partial<ErrorContext> & { timeoutMs?: number },
    code: ErrorCode = ERROR_CODES.TIMEOUT_OPERATION
  ) {
    super(code, message, context)
    this.timeoutMs = context?.timeoutMs
  }

  static operation(operation: string, timeoutMs: number): TimeoutError {
    return new TimeoutError(
      `Operation "${operation}" timed out after ${timeoutMs}ms`,
      { operation, timeoutMs },
      ERROR_CODES.TIMEOUT_OPERATION
    )
  }

  static stream(timeoutMs: number, context?: Partial<ErrorContext>): TimeoutError {
    return new TimeoutError(
      `Stream timed out after ${timeoutMs}ms`,
      { ...context, timeoutMs },
      ERROR_CODES.TIMEOUT_STREAM
    )
  }

  static request(timeoutMs: number, context?: Partial<ErrorContext>): TimeoutError {
    return new TimeoutError(
      `Request timed out after ${timeoutMs}ms`,
      { ...context, timeoutMs },
      ERROR_CODES.TIMEOUT_REQUEST
    )
  }
}

/**
 * Rate limit errors (user, provider, global).
 */
export class RateLimitError extends BaseError {
  /** Retry after seconds */
  readonly retryAfter: number | undefined

  constructor(
    message: string,
    context?: Partial<ErrorContext> & { retryAfter?: number },
    code: ErrorCode = ERROR_CODES.RATE_LIMIT_USER
  ) {
    super(code, message, context)
    this.retryAfter = context?.retryAfter
  }

  static user(retryAfter?: number): RateLimitError {
    return new RateLimitError(
      'User rate limit exceeded',
      retryAfter !== undefined ? { retryAfter } : undefined,
      ERROR_CODES.RATE_LIMIT_USER
    )
  }

  static provider(provider: string, retryAfter?: number): RateLimitError {
    const ctx: Partial<ErrorContext> & { retryAfter?: number } =
      retryAfter !== undefined
        ? { metadata: { provider }, retryAfter }
        : { metadata: { provider } }
    return new RateLimitError(
      `Rate limit exceeded for provider: ${provider}`,
      ctx,
      ERROR_CODES.RATE_LIMIT_PROVIDER
    )
  }

  static global(retryAfter?: number): RateLimitError {
    return new RateLimitError(
      'Global rate limit exceeded',
      retryAfter !== undefined ? { retryAfter } : undefined,
      ERROR_CODES.RATE_LIMIT_GLOBAL
    )
  }
}

/**
 * Security errors (injection, unauthorized, forbidden).
 */
export class SecurityError extends BaseError {
  constructor(
    message: string,
    context?: Partial<ErrorContext>,
    code: ErrorCode = ERROR_CODES.SECURITY_INJECTION
  ) {
    super(code, message, context)
  }

  static injection(context?: Partial<ErrorContext>): SecurityError {
    return new SecurityError(
      'Potential injection attack detected',
      context,
      ERROR_CODES.SECURITY_INJECTION
    )
  }

  static unauthorized(context?: Partial<ErrorContext>): SecurityError {
    return new SecurityError(
      'Unauthorized access',
      context,
      ERROR_CODES.SECURITY_UNAUTHORIZED
    )
  }

  static forbidden(context?: Partial<ErrorContext>): SecurityError {
    return new SecurityError(
      'Access forbidden',
      context,
      ERROR_CODES.SECURITY_FORBIDDEN
    )
  }
}

/**
 * Unknown/unclassified errors.
 */
export class UnknownError extends BaseError {
  constructor(message: string, context?: Partial<ErrorContext>) {
    super(ERROR_CODES.UNKNOWN, message, context)
  }

  /**
   * Wraps any error as UnknownError.
   */
  static wrap(error: unknown, context?: Partial<ErrorContext>): UnknownError {
    if (error instanceof BaseError) {
      return new UnknownError(error.message, {
        ...context,
        cause: error,
      })
    }

    if (error instanceof Error) {
      return new UnknownError(error.message, {
        ...context,
        cause: error,
      })
    }

    return new UnknownError(String(error), context)
  }
}

// ============================================================================
// Type Guards
// ============================================================================

/**
 * Checks if error is a BaseError.
 */
export function isBaseError(error: unknown): error is BaseError {
  return error instanceof BaseError
}

/**
 * Checks if error is retryable.
 */
export function isRetryable(error: unknown): boolean {
  if (isBaseError(error)) {
    return error.retryable
  }
  return false
}

/**
 * Checks if error is a network error.
 */
export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError
}

/**
 * Checks if error is a provider error.
 */
export function isProviderError(error: unknown): error is ProviderError {
  return error instanceof ProviderError
}

/**
 * Checks if error is a validation error.
 */
export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError
}

/**
 * Checks if error is a timeout error.
 */
export function isTimeoutError(error: unknown): error is TimeoutError {
  return error instanceof TimeoutError
}

/**
 * Checks if error is a rate limit error.
 */
export function isRateLimitError(error: unknown): error is RateLimitError {
  return error instanceof RateLimitError
}

/**
 * Checks if error is a security error.
 */
export function isSecurityError(error: unknown): error is SecurityError {
  return error instanceof SecurityError
}
