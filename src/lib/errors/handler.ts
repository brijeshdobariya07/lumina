/**
 * Central Error Handler
 *
 * Unified error handling system for normalizing, processing,
 * and recovering from errors across the application.
 *
 * @module lib/errors/handler
 *
 * @remarks
 * Handler Responsibilities:
 * 1. Normalize errors to BaseError format
 * 2. Attach context and metadata
 * 3. Decide recovery path
 * 4. Trigger notifications
 * 5. Prevent duplicate handling
 *
 * All errors should pass through this handler.
 *
 * @example
 * try {
 *   await riskyOperation();
 * } catch (error) {
 *   const result = await handleError(error, {
 *     source: 'ai-generation',
 *     operation: 'generateConfig',
 *   });
 *   if (!result.recovered) {
 *     showErrorUI(result.userMessage);
 *   }
 * }
 */

import type { ProductConfig } from '@/types/config'
import { DEFAULT_CONFIG } from '@/types/config'
import {
  type BaseError,
  NetworkError,
  ProviderError,
  ValidationError,
  TimeoutError,
  RateLimitError,
  SecurityError,
  UnknownError,
  isBaseError,
  type ErrorContext,
  type ErrorCode,
  ERROR_CODES,
} from './types'
import {
  executeRecovery,
  withRetry,
  degradationManager,
  circuitBreakerRegistry,
  type RetryConfig,
  type RecoveryResult,
} from './recovery'

// ============================================================================
// Handler Types
// ============================================================================

/**
 * Error handler configuration.
 */
export interface ErrorHandlerConfig {
  /** Enable automatic recovery */
  autoRecover: boolean
  /** Enable retry for retryable errors */
  autoRetry: boolean
  /** Retry configuration */
  retryConfig: Partial<RetryConfig>
  /** Log errors in development */
  logInDev: boolean
  /** Callback for error notifications */
  onError?: (error: BaseError) => void
  /** Callback for recovery */
  onRecovery?: (result: RecoveryResult) => void
}

/**
 * Default handler configuration.
 */
export const DEFAULT_HANDLER_CONFIG: ErrorHandlerConfig = {
  autoRecover: true,
  autoRetry: true,
  retryConfig: {},
  logInDev: true,
}

/**
 * Error handling result.
 */
export interface ErrorHandleResult {
  /** Original error */
  error: BaseError
  /** Whether error was recovered from */
  recovered: boolean
  /** Recovery result (if attempted) */
  recovery: RecoveryResult | undefined
  /** User-safe message */
  userMessage: string
  /** Recommended action */
  action: 'retry' | 'reload' | 'continue' | 'contact-support'
  /** State to use (current or recovered) */
  state: ProductConfig
}

// ============================================================================
// Error Classification
// ============================================================================

/**
 * Classifies an unknown error into a specific error type.
 *
 * @param error - Error to classify
 * @param context - Additional context
 * @returns Classified BaseError
 */
export function classifyError(
  error: unknown,
  context?: Partial<ErrorContext>
): BaseError {
  // Already a BaseError
  if (isBaseError(error)) {
    return context ? error.withContext(context) : error
  }

  // Standard Error
  if (error instanceof Error) {
    const message = error.message.toLowerCase()

    // Network errors
    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('connection') ||
      message.includes('econnrefused')
    ) {
      return new NetworkError(error.message, { ...context, cause: error })
    }

    // Timeout errors
    if (
      message.includes('timeout') ||
      message.includes('timed out') ||
      message.includes('aborted')
    ) {
      return new TimeoutError(error.message, { ...context, cause: error })
    }

    // Rate limit errors
    if (
      message.includes('rate limit') ||
      message.includes('too many requests') ||
      message.includes('429')
    ) {
      return new RateLimitError(error.message, { ...context, cause: error })
    }

    // Provider errors
    if (
      message.includes('openai') ||
      message.includes('anthropic') ||
      message.includes('api error') ||
      message.includes('model')
    ) {
      return new ProviderError(error.message, { ...context, cause: error })
    }

    // Validation errors
    if (
      message.includes('invalid') ||
      message.includes('validation') ||
      message.includes('schema')
    ) {
      return new ValidationError(error.message, { ...context, cause: error })
    }

    // Security errors
    if (
      message.includes('injection') ||
      message.includes('unauthorized') ||
      message.includes('forbidden')
    ) {
      return new SecurityError(error.message, { ...context, cause: error })
    }

    // Unknown
    return new UnknownError(error.message, { ...context, cause: error })
  }

  // Non-Error thrown
  return new UnknownError(String(error), context)
}

// ============================================================================
// Deduplication
// ============================================================================

/**
 * Error deduplication cache.
 */
class ErrorDeduplicator {
  private readonly cache = new Map<string, number>()
  private readonly windowMs: number
  private readonly maxDuplicates: number

  constructor(windowMs: number = 5000, maxDuplicates: number = 3) {
    this.windowMs = windowMs
    this.maxDuplicates = maxDuplicates
  }

  /**
   * Generates a key for deduplication.
   */
  private getKey(error: BaseError): string {
    return `${error.code}:${error.message.slice(0, 100)}`
  }

  /**
   * Checks if error is a duplicate.
   */
  isDuplicate(error: BaseError): boolean {
    const key = this.getKey(error)
    const now = Date.now()

    // Clean old entries
    for (const [k, timestamp] of this.cache) {
      if (now - timestamp > this.windowMs) {
        this.cache.delete(k)
      }
    }

    // Count occurrences
    let count = 0
    for (const [k] of this.cache) {
      if (k.startsWith(key.split(':')[0] ?? '')) {
        count++
      }
    }

    // Record this error
    this.cache.set(`${key}:${now}`, now)

    return count >= this.maxDuplicates
  }

  /**
   * Clears the cache.
   */
  clear(): void {
    this.cache.clear()
  }
}

const errorDeduplicator = new ErrorDeduplicator()

// ============================================================================
// Central Handler
// ============================================================================

/**
 * Handles an error with classification, recovery, and user messaging.
 *
 * @param error - Error to handle
 * @param context - Error context
 * @param currentState - Current application state
 * @param config - Handler configuration
 * @returns Error handling result
 *
 * @example
 * const result = await handleError(error, {
 *   source: 'chat-input',
 *   operation: 'sendMessage',
 * });
 *
 * if (!result.recovered) {
 *   showError(result.userMessage);
 * }
 */
export async function handleError(
  error: unknown,
  context?: Partial<ErrorContext>,
  currentState: ProductConfig = DEFAULT_CONFIG,
  config: Partial<ErrorHandlerConfig> = {}
): Promise<ErrorHandleResult> {
  const fullConfig = { ...DEFAULT_HANDLER_CONFIG, ...config }

  // Classify error
  const classifiedError = classifyError(error, context)

  // Check for duplicates
  if (errorDeduplicator.isDuplicate(classifiedError)) {
    return {
      error: classifiedError,
      recovered: false,
      recovery: undefined,
      userMessage: 'Multiple errors occurred. Please wait and try again.',
      action: 'retry',
      state: currentState,
    }
  }

  // Log in development
  if (fullConfig.logInDev && process.env.NODE_ENV === 'development') {
    logError(classifiedError)
  }

  // Notify error callback
  fullConfig.onError?.(classifiedError)

  // Determine recommended action
  const action = getRecommendedAction(classifiedError)

  // Attempt recovery if enabled
  let recovered = false
  let recovery: RecoveryResult | undefined
  let finalState = currentState

  if (fullConfig.autoRecover) {
    recovery = await executeRecovery(classifiedError, currentState)
    recovered = recovery.success

    if (recovered && recovery.state) {
      finalState = recovery.state
    }

    fullConfig.onRecovery?.(recovery)
  }

  return {
    error: classifiedError,
    recovered,
    recovery,
    userMessage: classifiedError.userMessage,
    action,
    state: finalState,
  }
}

/**
 * Gets recommended user action based on error.
 */
function getRecommendedAction(error: BaseError): ErrorHandleResult['action'] {
  switch (error.recovery) {
    case 'retry':
      return 'retry'
    case 'stop':
      return error.severity === 'critical' ? 'reload' : 'contact-support'
    case 'degrade':
      return 'continue'
    default:
      return 'retry'
  }
}

// ============================================================================
// Error Logging
// ============================================================================

/**
 * Logs error details (development only).
 */
function logError(error: BaseError): void {
  const logData = {
    name: error.name,
    code: error.code,
    message: error.message,
    severity: error.severity,
    recovery: error.recovery,
    context: {
      ...error.context,
      cause: error.context.cause?.message,
    },
    stack: error.stack?.split('\n').slice(0, 5).join('\n'),
  }

  console.error('[Error Handler]', logData)
}

// ============================================================================
// Wrapped Execution
// ============================================================================

/**
 * Options for wrapped execution.
 */
export interface WrapOptions<T> {
  /** Context for error handling */
  context?: Partial<ErrorContext>
  /** Fallback value on error */
  fallback?: T
  /** Whether to retry on failure */
  retry?: boolean
  /** Retry configuration */
  retryConfig?: Partial<RetryConfig>
  /** Circuit breaker ID */
  circuitBreakerId?: string
  /** Current state for recovery */
  currentState?: ProductConfig
}

/**
 * Wrapped execution result.
 */
export interface WrapResult<T> {
  /** Whether execution succeeded */
  success: boolean
  /** Result value (if success) */
  value?: T
  /** Error handle result (if error) */
  error?: ErrorHandleResult
}

/**
 * Wraps an async operation with error handling.
 *
 * @param operation - Operation to execute
 * @param options - Wrap options
 * @returns Wrapped result
 *
 * @example
 * const result = await wrapAsync(
 *   () => generateConfig(prompt),
 *   {
 *     context: { operation: 'generateConfig' },
 *     fallback: defaultConfig,
 *     retry: true,
 *   }
 * );
 *
 * if (result.success) {
 *   useConfig(result.value);
 * } else {
 *   showError(result.error?.userMessage);
 * }
 */
export async function wrapAsync<T>(
  operation: () => Promise<T>,
  options: WrapOptions<T> = {}
): Promise<WrapResult<T>> {
  const {
    context,
    fallback,
    retry = false,
    retryConfig,
    circuitBreakerId,
    currentState,
  } = options

  try {
    // Check circuit breaker
    if (circuitBreakerId) {
      const breaker = circuitBreakerRegistry.get(circuitBreakerId)
      if (!breaker.canExecute()) {
        const error = await handleError(
          new ProviderError('Circuit breaker open'),
          context,
          currentState
        )
        if (fallback !== undefined) {
          return { success: true, value: fallback }
        }
        return { success: false, error }
      }
    }

    // Execute with optional retry
    let result: T
    if (retry) {
      const retryResult = await withRetry(operation, retryConfig)
      if (!retryResult.success) {
        throw retryResult.error
      }
      result = retryResult.value!
    } else {
      result = await operation()
    }

    // Record success
    if (circuitBreakerId) {
      circuitBreakerRegistry.get(circuitBreakerId).recordSuccess()
    }

    return { success: true, value: result }
  } catch (err) {
    // Record failure
    if (circuitBreakerId) {
      circuitBreakerRegistry.get(circuitBreakerId).recordFailure()
    }

    // Handle error
    const errorResult = await handleError(err, context, currentState)

    // Return fallback if available
    if (fallback !== undefined && errorResult.recovered) {
      return { success: true, value: fallback }
    }

    return { success: false, error: errorResult }
  }
}

// ============================================================================
// Health Monitoring
// ============================================================================

/**
 * System health status.
 */
export interface HealthStatus {
  /** Overall health */
  healthy: boolean
  /** Provider availability */
  providerAvailable: boolean
  /** Validation failure rate */
  validationFailureRate: number
  /** Stream stability */
  streamStable: boolean
  /** Degradation state */
  degradationLevel: string
  /** Circuit breaker states */
  circuitBreakers: Record<string, string>
  /** Last check timestamp */
  timestamp: number
}

/**
 * Health check counters.
 */
const healthCounters = {
  validationTotal: 0,
  validationFailures: 0,
  streamTotal: 0,
  streamFailures: 0,
}

/**
 * Records a validation result.
 */
export function recordValidation(success: boolean): void {
  healthCounters.validationTotal++
  if (!success) {
    healthCounters.validationFailures++
  }
}

/**
 * Records a stream result.
 */
export function recordStream(success: boolean): void {
  healthCounters.streamTotal++
  if (!success) {
    healthCounters.streamFailures++
  }
}

/**
 * Gets current system health status.
 */
export function getHealthStatus(): HealthStatus {
  const circuitBreakers: Record<string, string> = {}
  const allStats = circuitBreakerRegistry.getAllStats()
  for (const [id, stats] of Object.entries(allStats)) {
    circuitBreakers[id] = stats.state
  }

  const validationFailureRate =
    healthCounters.validationTotal > 0
      ? healthCounters.validationFailures / healthCounters.validationTotal
      : 0

  const streamFailureRate =
    healthCounters.streamTotal > 0
      ? healthCounters.streamFailures / healthCounters.streamTotal
      : 0

  const degradationState = degradationManager.getState()

  // Determine overall health
  const providerBreaker = circuitBreakerRegistry.get('ai-provider')
  const providerAvailable = providerBreaker.canExecute()
  const streamStable = streamFailureRate < 0.3
  const healthy =
    providerAvailable &&
    streamStable &&
    validationFailureRate < 0.5 &&
    degradationState.level === 'none'

  return {
    healthy,
    providerAvailable,
    validationFailureRate,
    streamStable,
    degradationLevel: degradationState.level,
    circuitBreakers,
    timestamp: Date.now(),
  }
}

/**
 * Resets health counters.
 */
export function resetHealthCounters(): void {
  healthCounters.validationTotal = 0
  healthCounters.validationFailures = 0
  healthCounters.streamTotal = 0
  healthCounters.streamFailures = 0
}

// ============================================================================
// User-Safe Messaging
// ============================================================================

/**
 * Maps error codes to user-friendly messages.
 */
const USER_MESSAGES: Record<ErrorCode, string> = {
  [ERROR_CODES.NETWORK_UNAVAILABLE]: 'Connection lost. Please check your internet.',
  [ERROR_CODES.NETWORK_TIMEOUT]: 'Connection timed out. Please try again.',
  [ERROR_CODES.NETWORK_DNS]: 'Unable to reach server. Please try again later.',
  [ERROR_CODES.NETWORK_SSL]: 'Secure connection failed. Please try again.',
  [ERROR_CODES.PROVIDER_UNAVAILABLE]: 'AI service unavailable. Please try again.',
  [ERROR_CODES.PROVIDER_RESPONSE_INVALID]: 'Unexpected response. Please try again.',
  [ERROR_CODES.PROVIDER_QUOTA_EXCEEDED]: 'Service limit reached. Please wait.',
  [ERROR_CODES.PROVIDER_MODEL_ERROR]: 'AI processing failed. Please try again.',
  [ERROR_CODES.VALIDATION_SCHEMA]: 'Invalid configuration. Please try different values.',
  [ERROR_CODES.VALIDATION_BUSINESS_RULE]: 'Configuration not allowed. Please adjust.',
  [ERROR_CODES.VALIDATION_INPUT]: 'Invalid input. Please check and try again.',
  [ERROR_CODES.VALIDATION_OUTPUT]: 'Processing failed. Please try again.',
  [ERROR_CODES.STATE_CORRUPTED]: 'Application error. Please reload the page.',
  [ERROR_CODES.STATE_INCONSISTENT]: 'State error. Changes reverted.',
  [ERROR_CODES.STATE_MISSING]: 'Missing data. Using defaults.',
  [ERROR_CODES.TIMEOUT_OPERATION]: 'Operation timed out. Please try again.',
  [ERROR_CODES.TIMEOUT_STREAM]: 'Response interrupted. Please try again.',
  [ERROR_CODES.TIMEOUT_REQUEST]: 'Request timed out. Please try again.',
  [ERROR_CODES.RATE_LIMIT_USER]: 'Too many requests. Please wait a moment.',
  [ERROR_CODES.RATE_LIMIT_PROVIDER]: 'Service busy. Please wait and retry.',
  [ERROR_CODES.RATE_LIMIT_GLOBAL]: 'System busy. Please try again later.',
  [ERROR_CODES.SECURITY_INJECTION]: 'Invalid request detected.',
  [ERROR_CODES.SECURITY_UNAUTHORIZED]: 'Access denied.',
  [ERROR_CODES.SECURITY_FORBIDDEN]: 'Operation not allowed.',
  [ERROR_CODES.UNKNOWN]: 'Something went wrong. Please try again.',
}

/**
 * Gets user-friendly message for an error code.
 *
 * @param code - Error code
 * @returns User-friendly message
 */
export function getUserMessage(code: ErrorCode): string {
  return USER_MESSAGES[code] ?? USER_MESSAGES[ERROR_CODES.UNKNOWN]
}
