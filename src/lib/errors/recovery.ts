/**
 * Recovery Strategies & Circuit Breaker
 *
 * Implements automatic recovery mechanisms and circuit breaker pattern
 * for resilient error handling.
 *
 * @module lib/errors/recovery
 *
 * @remarks
 * Recovery Strategies:
 * 1. Retry - Exponential backoff with jitter
 * 2. Fallback - Use cached/default values
 * 3. Rollback - Restore previous state
 * 4. Degrade - Reduce functionality
 * 5. Stop - Terminate operation
 *
 * Circuit Breaker:
 * - Trips after 3 consecutive failures
 * - Cooldown: 60 seconds
 * - Auto-recovery with half-open state
 *
 * @example
 * const result = await withRetry(
 *   () => fetchData(),
 *   { maxRetries: 2, baseDelay: 1000 }
 * );
 */

import type { ProductConfig } from '@/types/config'
import { DEFAULT_CONFIG } from '@/types/config'
import {
  type BaseError,
  type RecoveryStrategy,
  isRetryable,
  isBaseError,
} from './types'

// ============================================================================
// Retry Configuration
// ============================================================================

/**
 * Retry configuration options.
 */
export interface RetryConfig {
  /** Maximum retry attempts */
  maxRetries: number
  /** Base delay in milliseconds */
  baseDelay: number
  /** Maximum delay in milliseconds */
  maxDelay: number
  /** Backoff multiplier */
  multiplier: number
  /** Jitter factor (0-1) */
  jitter: number
  /** Whether to use exponential backoff */
  exponential: boolean
}

/**
 * Default retry configuration.
 */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 2,
  baseDelay: 1000,
  maxDelay: 10000,
  multiplier: 2,
  jitter: 0.1,
  exponential: true,
}

// ============================================================================
// Retry Logic
// ============================================================================

/**
 * Calculates delay for retry attempt with exponential backoff and jitter.
 *
 * @param attempt - Current attempt number (0-indexed)
 * @param config - Retry configuration
 * @returns Delay in milliseconds
 */
export function calculateRetryDelay(attempt: number, config: RetryConfig = DEFAULT_RETRY_CONFIG): number {
  const { baseDelay, maxDelay, multiplier, jitter, exponential } = config

  // Calculate base delay
  let delay: number
  if (exponential) {
    delay = baseDelay * Math.pow(multiplier, attempt)
  } else {
    delay = baseDelay
  }

  // Apply jitter
  const jitterAmount = delay * jitter
  const randomJitter = (Math.random() * 2 - 1) * jitterAmount
  delay += randomJitter

  // Clamp to max
  return Math.min(delay, maxDelay)
}

/**
 * Sleeps for specified duration.
 *
 * @param ms - Milliseconds to sleep
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Result of retry operation.
 */
export interface RetryResult<T> {
  /** Whether operation succeeded */
  success: boolean
  /** Result value (if success) */
  value: T | undefined
  /** Final error (if failed) */
  error: Error | undefined
  /** Number of attempts made */
  attempts: number
}

/**
 * Executes an operation with automatic retry.
 *
 * @param operation - Async operation to execute
 * @param config - Retry configuration
 * @returns Retry result
 *
 * @example
 * const result = await withRetry(
 *   () => callAI(prompt),
 *   { maxRetries: 2, baseDelay: 1000 }
 * );
 *
 * if (result.success) {
 *   useResult(result.value);
 * }
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {}
): Promise<RetryResult<T>> {
  const fullConfig = { ...DEFAULT_RETRY_CONFIG, ...config }
  let lastError: Error | undefined
  let attempts = 0

  for (let attempt = 0; attempt <= fullConfig.maxRetries; attempt++) {
    attempts = attempt + 1

    try {
      const value = await operation()
      return { success: true, value, error: undefined, attempts }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      // Check if retryable
      if (!isRetryable(error) && isBaseError(error)) {
        return { success: false, value: undefined, error: lastError, attempts }
      }

      // Don't delay after last attempt
      if (attempt < fullConfig.maxRetries) {
        const delay = calculateRetryDelay(attempt, fullConfig)
        await sleep(delay)
      }
    }
  }

  return { success: false, value: undefined, error: lastError, attempts }
}

// ============================================================================
// Circuit Breaker
// ============================================================================

/**
 * Circuit breaker states.
 */
export type CircuitState = 'closed' | 'open' | 'half-open'

/**
 * Circuit breaker configuration.
 */
export interface CircuitBreakerConfig {
  /** Failures before opening circuit */
  failureThreshold: number
  /** Cooldown period in milliseconds */
  cooldownMs: number
  /** Successes needed to close from half-open */
  successThreshold: number
}

/**
 * Default circuit breaker configuration.
 */
export const DEFAULT_CIRCUIT_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 3,
  cooldownMs: 60000, // 60 seconds
  successThreshold: 1,
}

/**
 * Circuit breaker statistics.
 */
export interface CircuitStats {
  state: CircuitState
  failures: number
  successes: number
  lastFailure: number | null
  lastSuccess: number | null
  lastStateChange: number
}

/**
 * Circuit breaker for preventing cascading failures.
 *
 * States:
 * - Closed: Normal operation, tracking failures
 * - Open: Rejecting requests, waiting for cooldown
 * - Half-Open: Testing with limited requests
 *
 * @example
 * const breaker = new CircuitBreaker('ai-provider');
 *
 * if (breaker.canExecute()) {
 *   try {
 *     await aiCall();
 *     breaker.recordSuccess();
 *   } catch (error) {
 *     breaker.recordFailure();
 *   }
 * }
 */
export class CircuitBreaker {
  private readonly id: string
  private readonly config: CircuitBreakerConfig
  private state: CircuitState = 'closed'
  private failures = 0
  private successes = 0
  private lastFailure: number | null = null
  private lastSuccess: number | null = null
  private lastStateChange = Date.now()

  constructor(id: string, config: Partial<CircuitBreakerConfig> = {}) {
    this.id = id
    this.config = { ...DEFAULT_CIRCUIT_CONFIG, ...config }
  }

  /**
   * Gets current circuit state.
   */
  getState(): CircuitState {
    this.checkCooldown()
    return this.state
  }

  /**
   * Gets circuit statistics.
   */
  getStats(): CircuitStats {
    return {
      state: this.getState(),
      failures: this.failures,
      successes: this.successes,
      lastFailure: this.lastFailure,
      lastSuccess: this.lastSuccess,
      lastStateChange: this.lastStateChange,
    }
  }

  /**
   * Checks if operation can be executed.
   */
  canExecute(): boolean {
    this.checkCooldown()

    switch (this.state) {
      case 'closed':
        return true
      case 'open':
        return false
      case 'half-open':
        return true // Allow test request
    }
  }

  /**
   * Records a successful operation.
   */
  recordSuccess(): void {
    this.successes++
    this.lastSuccess = Date.now()

    if (this.state === 'half-open') {
      if (this.successes >= this.config.successThreshold) {
        this.transitionTo('closed')
        this.reset()
      }
    } else if (this.state === 'closed') {
      // Reset failure count on success
      this.failures = 0
    }
  }

  /**
   * Records a failed operation.
   */
  recordFailure(): void {
    this.failures++
    this.lastFailure = Date.now()

    if (this.state === 'half-open') {
      // Immediately open on failure in half-open
      this.transitionTo('open')
    } else if (this.state === 'closed') {
      if (this.failures >= this.config.failureThreshold) {
        this.transitionTo('open')
      }
    }
  }

  /**
   * Manually resets the circuit breaker.
   */
  reset(): void {
    this.failures = 0
    this.successes = 0
    if (this.state !== 'closed') {
      this.transitionTo('closed')
    }
  }

  /**
   * Forces circuit to open state.
   */
  forceOpen(): void {
    this.transitionTo('open')
  }

  /**
   * Checks if cooldown period has passed and transitions to half-open.
   */
  private checkCooldown(): void {
    if (this.state === 'open') {
      const elapsed = Date.now() - this.lastStateChange
      if (elapsed >= this.config.cooldownMs) {
        this.transitionTo('half-open')
        this.successes = 0 // Reset success counter for half-open testing
      }
    }
  }

  /**
   * Transitions to a new state.
   */
  private transitionTo(newState: CircuitState): void {
    if (this.state !== newState) {
      this.state = newState
      this.lastStateChange = Date.now()

      // Log state change in development
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[Circuit Breaker: ${this.id}] State changed to: ${newState}`)
      }
    }
  }
}

// ============================================================================
// Circuit Breaker Registry
// ============================================================================

/**
 * Registry for managing multiple circuit breakers.
 */
class CircuitBreakerRegistry {
  private readonly breakers = new Map<string, CircuitBreaker>()

  /**
   * Gets or creates a circuit breaker for the given ID.
   */
  get(id: string, config?: Partial<CircuitBreakerConfig>): CircuitBreaker {
    let breaker = this.breakers.get(id)
    if (!breaker) {
      breaker = new CircuitBreaker(id, config)
      this.breakers.set(id, breaker)
    }
    return breaker
  }

  /**
   * Gets all circuit breaker stats.
   */
  getAllStats(): Record<string, CircuitStats> {
    const stats: Record<string, CircuitStats> = {}
    for (const [id, breaker] of this.breakers) {
      stats[id] = breaker.getStats()
    }
    return stats
  }

  /**
   * Resets all circuit breakers.
   */
  resetAll(): void {
    for (const breaker of this.breakers.values()) {
      breaker.reset()
    }
  }
}

/**
 * Global circuit breaker registry.
 */
export const circuitBreakerRegistry = new CircuitBreakerRegistry()

// ============================================================================
// Recovery Executors
// ============================================================================

/**
 * Fallback value provider.
 */
export type FallbackProvider<T> = () => T | Promise<T>

/**
 * Executes operation with fallback on failure.
 *
 * @param operation - Primary operation
 * @param fallback - Fallback value or provider
 * @returns Result from operation or fallback
 */
export async function withFallback<T>(
  operation: () => Promise<T>,
  fallback: T | FallbackProvider<T>
): Promise<T> {
  try {
    return await operation()
  } catch {
    if (typeof fallback === 'function') {
      return await (fallback as FallbackProvider<T>)()
    }
    return fallback
  }
}

/**
 * Executes operation with circuit breaker protection.
 *
 * @param breakerId - Circuit breaker identifier
 * @param operation - Operation to execute
 * @param fallback - Optional fallback on circuit open
 * @returns Operation result or fallback
 */
export async function withCircuitBreaker<T>(
  breakerId: string,
  operation: () => Promise<T>,
  fallback?: T | FallbackProvider<T>
): Promise<T> {
  const breaker = circuitBreakerRegistry.get(breakerId)

  if (!breaker.canExecute()) {
    if (fallback !== undefined) {
      if (typeof fallback === 'function') {
        return await (fallback as FallbackProvider<T>)()
      }
      return fallback
    }
    throw new Error(`Circuit breaker "${breakerId}" is open`)
  }

  try {
    const result = await operation()
    breaker.recordSuccess()
    return result
  } catch (error) {
    breaker.recordFailure()
    throw error
  }
}

// ============================================================================
// State Rollback
// ============================================================================

/**
 * State snapshot for rollback.
 */
export interface StateSnapshot<T = ProductConfig> {
  /** Snapshot timestamp */
  timestamp: number
  /** Snapshot data */
  data: T
  /** Snapshot source */
  source: string
}

/**
 * State rollback manager.
 *
 * Maintains history of valid states for rollback on errors.
 */
export class RollbackManager<T = ProductConfig> {
  private readonly maxSnapshots: number
  private readonly snapshots: StateSnapshot<T>[] = []
  private readonly defaultState: T

  constructor(defaultState: T, maxSnapshots: number = 10) {
    this.defaultState = defaultState
    this.maxSnapshots = maxSnapshots
  }

  /**
   * Saves a state snapshot.
   *
   * @param state - State to save
   * @param source - Source identifier
   */
  saveSnapshot(state: T, source: string): void {
    const snapshot: StateSnapshot<T> = {
      timestamp: Date.now(),
      data: structuredClone(state),
      source,
    }

    this.snapshots.push(snapshot)

    // Trim to max size
    while (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.shift()
    }
  }

  /**
   * Gets the last valid snapshot.
   */
  getLastSnapshot(): StateSnapshot<T> | null {
    return this.snapshots[this.snapshots.length - 1] ?? null
  }

  /**
   * Rolls back to the last valid state.
   *
   * @returns Last valid state or default
   */
  rollback(): T {
    const snapshot = this.getLastSnapshot()
    return snapshot ? structuredClone(snapshot.data) : structuredClone(this.defaultState)
  }

  /**
   * Rolls back to a specific timestamp.
   *
   * @param timestamp - Target timestamp
   * @returns State at or before timestamp, or default
   */
  rollbackTo(timestamp: number): T {
    // Find snapshot at or before timestamp
    for (let i = this.snapshots.length - 1; i >= 0; i--) {
      const snapshot = this.snapshots[i]
      if (snapshot && snapshot.timestamp <= timestamp) {
        return structuredClone(snapshot.data)
      }
    }
    return structuredClone(this.defaultState)
  }

  /**
   * Gets snapshot history.
   */
  getHistory(): StateSnapshot<T>[] {
    return [...this.snapshots]
  }

  /**
   * Clears all snapshots.
   */
  clear(): void {
    this.snapshots.length = 0
  }
}

/**
 * Global configuration rollback manager.
 */
export const configRollbackManager = new RollbackManager(DEFAULT_CONFIG)

// ============================================================================
// Graceful Degradation
// ============================================================================

/**
 * Degradation levels for graceful degradation.
 */
export type DegradationLevel = 'none' | 'streaming' | 'ai' | 'full'

/**
 * Degradation state.
 */
export interface DegradationState {
  /** Current degradation level */
  level: DegradationLevel
  /** Timestamp when degradation started */
  startedAt: number | null
  /** Reason for degradation */
  reason: string | null
  /** Features disabled */
  disabledFeatures: string[]
}

/**
 * Manages graceful degradation of features.
 */
class DegradationManager {
  private state: DegradationState = {
    level: 'none',
    startedAt: null,
    reason: null,
    disabledFeatures: [],
  }

  /**
   * Gets current degradation state.
   */
  getState(): DegradationState {
    return { ...this.state }
  }

  /**
   * Checks if a feature is available.
   */
  isFeatureAvailable(feature: string): boolean {
    return !this.state.disabledFeatures.includes(feature)
  }

  /**
   * Enables degradation mode.
   *
   * @param level - Degradation level
   * @param reason - Reason for degradation
   */
  enable(level: DegradationLevel, reason: string): void {
    this.state.level = level
    this.state.startedAt = Date.now()
    this.state.reason = reason

    // Set disabled features based on level
    switch (level) {
      case 'streaming':
        this.state.disabledFeatures = ['streaming']
        break
      case 'ai':
        this.state.disabledFeatures = ['streaming', 'ai-generation']
        break
      case 'full':
        this.state.disabledFeatures = ['streaming', 'ai-generation', 'url-sync']
        break
      default:
        this.state.disabledFeatures = []
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[Degradation] Enabled level: ${level}, reason: ${reason}`)
    }
  }

  /**
   * Disables degradation mode.
   */
  disable(): void {
    this.state = {
      level: 'none',
      startedAt: null,
      reason: null,
      disabledFeatures: [],
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn('[Degradation] Disabled')
    }
  }
}

/**
 * Global degradation manager.
 */
export const degradationManager = new DegradationManager()

// ============================================================================
// Recovery Orchestrator
// ============================================================================

/**
 * Recovery result.
 */
export interface RecoveryResult {
  /** Whether recovery was successful */
  success: boolean
  /** Recovery strategy used */
  strategy: RecoveryStrategy
  /** Recovered state (if applicable) */
  state?: ProductConfig
  /** Message describing recovery */
  message: string
}

/**
 * Executes appropriate recovery strategy for an error.
 *
 * @param error - Error to recover from
 * @param currentState - Current application state
 * @returns Recovery result
 */
export async function executeRecovery(
  error: BaseError,
  currentState: ProductConfig
): Promise<RecoveryResult> {
  const strategy = error.recovery

  switch (strategy) {
    case 'retry':
      // Retry is handled externally via withRetry
      return {
        success: false,
        strategy,
        message: 'Retry should be handled by caller',
      }

    case 'fallback':
      // Use default configuration
      return {
        success: true,
        strategy,
        state: DEFAULT_CONFIG,
        message: 'Recovered using default configuration',
      }

    case 'rollback': {
      // Rollback to last valid state
      const restoredState = configRollbackManager.rollback()
      return {
        success: true,
        strategy,
        state: restoredState,
        message: 'Rolled back to previous valid state',
      }
    }

    case 'degrade':
      // Enable graceful degradation
      degradationManager.enable('ai', error.message)
      return {
        success: true,
        strategy,
        state: currentState,
        message: 'Operating in degraded mode',
      }

    case 'stop':
      // Hard stop - no automatic recovery
      return {
        success: false,
        strategy,
        message: 'Operation stopped. User action required.',
      }

    default:
      return {
        success: false,
        strategy: 'stop',
        message: 'Unknown recovery strategy',
      }
  }
}
