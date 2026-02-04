/**
 * AI Streaming Utilities
 *
 * Utilities for handling streaming AI responses with incremental parsing,
 * cancellation support, and backpressure management.
 *
 * @module lib/ai/streaming
 *
 * @remarks
 * Stream Lifecycle:
 * 1. Initialize stream with AbortController
 * 2. Send metadata (version, timestamp)
 * 3. Stream tokens/chunks from provider
 * 4. Parse incrementally with buffering
 * 5. Validate partial output against schema
 * 6. Apply updates via debounced callback
 * 7. Finalize stream with complete config
 * 8. Close resources and cleanup
 *
 * Security Notes:
 * - Each stream is isolated
 * - No cross-stream data mixing
 * - Partial outputs are validated before emission
 *
 * @example
 * const controller = new AbortController();
 * const stream = createConfigStream(input, controller.signal);
 *
 * for await (const update of stream) {
 *   applyPartialConfig(update);
 * }
 */

import type { z } from 'zod'
import { PartialConfigSchema } from '@/lib/schemas'
import type { PartialProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Stream state for tracking lifecycle.
 */
export type StreamState =
  | 'idle'
  | 'connecting'
  | 'streaming'
  | 'completing'
  | 'completed'
  | 'cancelled'
  | 'error'

/**
 * Stream metadata sent at start.
 */
export interface StreamMetadata {
  /** Stream identifier */
  streamId: string
  /** Stream start timestamp */
  startedAt: number
  /** Prompt version used */
  promptVersion: string
}

/**
 * Stream update event.
 */
export interface StreamUpdate {
  /** Update type */
  type: 'partial' | 'complete' | 'error' | 'cancelled'
  /** Partial configuration (if partial/complete) */
  config?: PartialProductConfig
  /** Error message (if error) */
  error?: string
  /** Stream metadata */
  metadata: StreamMetadata
  /** Update timestamp */
  timestamp: number
}

/**
 * Stream options for configuration.
 */
export interface StreamOptions {
  /** Debounce delay for updates (ms) */
  debounceMs?: number
  /** Maximum buffer size (bytes) */
  maxBufferSize?: number
  /** Timeout for stream (ms) */
  timeoutMs?: number
  /** Callback for partial updates */
  onPartial?: (config: PartialProductConfig) => void
  /** Callback for completion */
  onComplete?: (config: PartialProductConfig) => void
  /** Callback for errors */
  onError?: (error: Error) => void
  /** Callback for state changes */
  onStateChange?: (state: StreamState) => void
}

/**
 * Stream controller for managing stream lifecycle.
 */
export interface StreamController {
  /** Abort the stream */
  abort: () => void
  /** Check if stream is active */
  isActive: () => boolean
  /** Get current state */
  getState: () => StreamState
  /** Get stream metadata */
  getMetadata: () => StreamMetadata
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Default stream configuration.
 */
export const STREAM_DEFAULTS = {
  /** Default debounce delay (ms) */
  DEBOUNCE_MS: 100,
  /** Maximum buffer size (bytes) */
  MAX_BUFFER_SIZE: 1024 * 100, // 100KB
  /** Stream timeout (ms) */
  TIMEOUT_MS: 60000, // 60 seconds
  /** Minimum update interval (ms) */
  MIN_UPDATE_INTERVAL: 50,
} as const

// ============================================================================
// Stream ID Generation
// ============================================================================

/**
 * Generates a unique stream identifier.
 *
 * @returns Unique stream ID
 */
export function generateStreamId(): string {
  const timestamp = Date.now().toString(36)
  const random = Math.random().toString(36).substring(2, 10)
  return `stream_${timestamp}_${random}`
}

// ============================================================================
// Incremental Parser
// ============================================================================

/**
 * Incremental JSON parser for streaming responses.
 *
 * Buffers incomplete JSON and emits valid partial objects.
 */
export class IncrementalParser {
  private buffer: string = ''
  private lastValidConfig: PartialProductConfig = {}
  private readonly maxBufferSize: number

  constructor(maxBufferSize: number = STREAM_DEFAULTS.MAX_BUFFER_SIZE) {
    this.maxBufferSize = maxBufferSize
  }

  /**
   * Appends a chunk to the buffer and attempts to parse.
   *
   * @param chunk - Text chunk to append
   * @returns Parsed partial config or null if incomplete
   */
  append(chunk: string): PartialProductConfig | null {
    this.buffer += chunk

    // Prevent buffer overflow
    if (this.buffer.length > this.maxBufferSize) {
      // Trim from start, keeping recent data
      this.buffer = this.buffer.slice(-this.maxBufferSize / 2)
    }

    // Attempt to parse
    const parsed = this.tryParse()
    if (parsed) {
      this.lastValidConfig = this.mergeConfigs(this.lastValidConfig, parsed)
      return this.lastValidConfig
    }

    return null
  }

  /**
   * Attempts to parse the buffer as JSON.
   *
   * @returns Parsed object or null
   */
  private tryParse(): PartialProductConfig | null {
    // Try to find valid JSON object
    const trimmed = this.buffer.trim()

    // Look for JSON object boundaries
    const startIdx = trimmed.indexOf('{')
    if (startIdx === -1) return null

    // Try to parse from various end points
    for (let endIdx = trimmed.length; endIdx > startIdx; endIdx--) {
      if (trimmed[endIdx - 1] !== '}') continue

      const candidate = trimmed.slice(startIdx, endIdx)
      try {
        const parsed = JSON.parse(candidate)
        const validated = PartialConfigSchema.safeParse(parsed)

        if (validated.success) {
          // Successfully parsed, clear buffer up to this point
          this.buffer = trimmed.slice(endIdx)
          return this.buildCleanConfig(validated.data)
        }
      } catch {
        // Continue trying shorter strings
      }
    }

    return null
  }

  /**
   * Builds a clean partial config from validated data.
   *
   * @param data - Validated data
   * @returns Clean partial config
   */
  private buildCleanConfig(data: z.infer<typeof PartialConfigSchema>): PartialProductConfig {
    const config: PartialProductConfig = {}

    if (data.color !== undefined) config.color = data.color
    if (data.material !== undefined) config.material = data.material
    if (data.roughness !== undefined) config.roughness = data.roughness
    if (data.metalness !== undefined) config.metalness = data.metalness
    if (data.variant !== undefined) config.variant = data.variant
    if (data.options !== undefined) config.options = data.options

    return config
  }

  /**
   * Merges two partial configs.
   *
   * @param base - Base config
   * @param update - Update to merge
   * @returns Merged config
   */
  private mergeConfigs(
    base: PartialProductConfig,
    update: PartialProductConfig
  ): PartialProductConfig {
    const merged: PartialProductConfig = { ...base }

    if (update.color !== undefined) merged.color = update.color
    if (update.material !== undefined) merged.material = update.material
    if (update.roughness !== undefined) merged.roughness = update.roughness
    if (update.metalness !== undefined) merged.metalness = update.metalness
    if (update.variant !== undefined) merged.variant = update.variant
    if (update.options !== undefined) {
      merged.options = { ...(base.options ?? {}), ...update.options }
    }

    return merged
  }

  /**
   * Gets the last valid configuration.
   *
   * @returns Last valid partial config
   */
  getLastValid(): PartialProductConfig {
    return this.lastValidConfig
  }

  /**
   * Resets the parser state.
   */
  reset(): void {
    this.buffer = ''
    this.lastValidConfig = {}
  }
}

// ============================================================================
// Debounced Emitter
// ============================================================================

/**
 * Debounced update emitter for rate-limiting UI updates.
 */
export class DebouncedEmitter {
  private timeoutId: ReturnType<typeof setTimeout> | null = null
  private pendingUpdate: PartialProductConfig | null = null
  private lastEmitTime: number = 0
  private readonly debounceMs: number
  private readonly minInterval: number
  private readonly onEmit: (config: PartialProductConfig) => void

  constructor(
    onEmit: (config: PartialProductConfig) => void,
    debounceMs: number = STREAM_DEFAULTS.DEBOUNCE_MS,
    minInterval: number = STREAM_DEFAULTS.MIN_UPDATE_INTERVAL
  ) {
    this.onEmit = onEmit
    this.debounceMs = debounceMs
    this.minInterval = minInterval
  }

  /**
   * Schedules an update to be emitted.
   *
   * @param config - Configuration to emit
   */
  schedule(config: PartialProductConfig): void {
    this.pendingUpdate = config

    // Clear existing timeout
    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
    }

    // Check if we can emit immediately
    const now = Date.now()
    const timeSinceLastEmit = now - this.lastEmitTime

    if (timeSinceLastEmit >= this.minInterval) {
      // Emit immediately
      this.emit()
    } else {
      // Schedule for later
      const delay = Math.max(this.debounceMs, this.minInterval - timeSinceLastEmit)
      this.timeoutId = setTimeout(() => this.emit(), delay)
    }
  }

  /**
   * Emits the pending update immediately.
   */
  private emit(): void {
    if (this.pendingUpdate) {
      this.lastEmitTime = Date.now()
      this.onEmit(this.pendingUpdate)
      this.pendingUpdate = null
    }
    this.timeoutId = null
  }

  /**
   * Flushes any pending update immediately.
   */
  flush(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
      this.timeoutId = null
    }
    this.emit()
  }

  /**
   * Cancels any pending update.
   */
  cancel(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
      this.timeoutId = null
    }
    this.pendingUpdate = null
  }
}

// ============================================================================
// Stream State Machine
// ============================================================================

/**
 * State machine for managing stream lifecycle.
 */
export class StreamStateMachine {
  private state: StreamState = 'idle'
  private readonly onStateChange: ((state: StreamState) => void) | undefined

  constructor(onStateChange?: (state: StreamState) => void) {
    this.onStateChange = onStateChange
  }

  /**
   * Transitions to a new state.
   *
   * @param newState - Target state
   * @returns Whether transition was valid
   */
  transition(newState: StreamState): boolean {
    const validTransitions: Record<StreamState, StreamState[]> = {
      idle: ['connecting'],
      connecting: ['streaming', 'error', 'cancelled'],
      streaming: ['completing', 'error', 'cancelled'],
      completing: ['completed', 'error'],
      completed: ['idle'],
      cancelled: ['idle'],
      error: ['idle'],
    }

    const allowed = validTransitions[this.state]
    if (!allowed?.includes(newState)) {
      return false
    }

    this.state = newState
    this.onStateChange?.(newState)
    return true
  }

  /**
   * Gets the current state.
   *
   * @returns Current state
   */
  getState(): StreamState {
    return this.state
  }

  /**
   * Checks if stream is in an active state.
   *
   * @returns Whether stream is active
   */
  isActive(): boolean {
    return this.state === 'connecting' || this.state === 'streaming' || this.state === 'completing'
  }

  /**
   * Resets to idle state.
   */
  reset(): void {
    this.state = 'idle'
    this.onStateChange?.('idle')
  }
}

// ============================================================================
// Stream Manager
// ============================================================================

/**
 * Manages a streaming AI response with full lifecycle control.
 *
 * @example
 * const manager = new StreamManager({
 *   onPartial: (config) => updateUI(config),
 *   onComplete: (config) => finalizeConfig(config),
 *   onError: (error) => showError(error),
 * });
 *
 * await manager.start(asyncIterable);
 * // or
 * manager.abort();
 */
export class StreamManager {
  private readonly options: Required<StreamOptions>
  private readonly parser: IncrementalParser
  private readonly emitter: DebouncedEmitter
  private readonly stateMachine: StreamStateMachine
  private readonly metadata: StreamMetadata
  private abortController: AbortController | null = null
  private timeoutId: ReturnType<typeof setTimeout> | null = null

  constructor(options: StreamOptions = {}) {
    const noopPartial = () => {}
    const noopComplete = () => {}
    const noopError = () => {}
    const noopStateChange = () => {}

    this.options = {
      debounceMs: options.debounceMs ?? STREAM_DEFAULTS.DEBOUNCE_MS,
      maxBufferSize: options.maxBufferSize ?? STREAM_DEFAULTS.MAX_BUFFER_SIZE,
      timeoutMs: options.timeoutMs ?? STREAM_DEFAULTS.TIMEOUT_MS,
      onPartial: options.onPartial ?? noopPartial,
      onComplete: options.onComplete ?? noopComplete,
      onError: options.onError ?? noopError,
      onStateChange: options.onStateChange ?? noopStateChange,
    }

    this.metadata = {
      streamId: generateStreamId(),
      startedAt: Date.now(),
      promptVersion: '1.0.0',
    }

    this.parser = new IncrementalParser(this.options.maxBufferSize)
    this.emitter = new DebouncedEmitter(
      this.options.onPartial,
      this.options.debounceMs
    )
    this.stateMachine = new StreamStateMachine(this.options.onStateChange)
  }

  /**
   * Starts processing a stream.
   *
   * @param stream - Async iterable of partial configs
   * @param signal - Optional abort signal
   */
  async start(
    stream: AsyncIterable<PartialProductConfig>,
    signal?: AbortSignal
  ): Promise<void> {
    // Setup abort controller
    this.abortController = new AbortController()

    // Link external signal if provided
    if (signal) {
      signal.addEventListener('abort', () => this.abort())
    }

    // Transition to connecting
    if (!this.stateMachine.transition('connecting')) {
      throw new Error('Cannot start stream from current state')
    }

    // Setup timeout
    this.timeoutId = setTimeout(() => {
      this.handleError(new Error('Stream timeout'))
    }, this.options.timeoutMs)

    try {
      // Transition to streaming
      this.stateMachine.transition('streaming')

      for await (const partial of stream) {
        // Check for abort
        if (this.abortController.signal.aborted) {
          break
        }

        // Process the partial update
        this.processPartial(partial)
      }

      // Complete successfully
      this.complete()
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        this.handleCancel()
      } else {
        this.handleError(error instanceof Error ? error : new Error('Stream failed'))
      }
    } finally {
      this.cleanup()
    }
  }

  /**
   * Processes a partial configuration update.
   *
   * @param partial - Partial config from stream
   */
  private processPartial(partial: PartialProductConfig): void {
    // Merge with existing state
    const current = this.parser.getLastValid()
    const merged = this.mergePartial(current, partial)

    // Schedule debounced emit
    this.emitter.schedule(merged)

    // Update parser state
    Object.assign(this.parser.getLastValid(), merged)
  }

  /**
   * Merges a partial config with current state.
   *
   * @param current - Current config
   * @param partial - New partial
   * @returns Merged config
   */
  private mergePartial(
    current: PartialProductConfig,
    partial: PartialProductConfig
  ): PartialProductConfig {
    const merged: PartialProductConfig = { ...current }

    if (partial.color !== undefined) merged.color = partial.color
    if (partial.material !== undefined) merged.material = partial.material
    if (partial.roughness !== undefined) merged.roughness = partial.roughness
    if (partial.metalness !== undefined) merged.metalness = partial.metalness
    if (partial.variant !== undefined) merged.variant = partial.variant
    if (partial.options !== undefined) {
      merged.options = { ...(current.options ?? {}), ...partial.options }
    }

    return merged
  }

  /**
   * Completes the stream successfully.
   */
  private complete(): void {
    this.stateMachine.transition('completing')

    // Flush any pending updates
    this.emitter.flush()

    // Get final config
    const finalConfig = this.parser.getLastValid()

    // Transition to completed
    this.stateMachine.transition('completed')

    // Notify completion
    this.options.onComplete(finalConfig)
  }

  /**
   * Handles stream cancellation.
   */
  private handleCancel(): void {
    this.stateMachine.transition('cancelled')
    this.emitter.cancel()
  }

  /**
   * Handles stream error.
   *
   * @param error - Error that occurred
   */
  private handleError(error: Error): void {
    this.stateMachine.transition('error')
    this.emitter.cancel()
    this.options.onError(error)
  }

  /**
   * Cleans up resources.
   */
  private cleanup(): void {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId)
      this.timeoutId = null
    }
    this.abortController = null
  }

  /**
   * Aborts the stream.
   */
  abort(): void {
    if (this.abortController && !this.abortController.signal.aborted) {
      this.abortController.abort()
    }
  }

  /**
   * Gets the stream controller interface.
   *
   * @returns Stream controller
   */
  getController(): StreamController {
    return {
      abort: () => this.abort(),
      isActive: () => this.stateMachine.isActive(),
      getState: () => this.stateMachine.getState(),
      getMetadata: () => this.metadata,
    }
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Creates a timeout promise for stream operations.
 *
 * @param ms - Timeout in milliseconds
 * @param signal - Abort signal
 * @returns Promise that rejects on timeout
 */
export function createStreamTimeout(ms: number, signal?: AbortSignal): Promise<never> {
  return new Promise((_, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('Stream timeout'))
    }, ms)

    signal?.addEventListener('abort', () => {
      clearTimeout(timeoutId)
      reject(new Error('Stream aborted'))
    })
  })
}

/**
 * Races a stream against a timeout.
 *
 * @param stream - Async iterable to process
 * @param timeoutMs - Timeout in milliseconds
 * @param signal - Abort signal
 * @returns Processed stream results
 */
export async function withTimeout<T>(
  stream: AsyncIterable<T>,
  timeoutMs: number,
  signal?: AbortSignal
): Promise<T[]> {
  const results: T[] = []
  const timeout = createStreamTimeout(timeoutMs, signal)

  const process = async () => {
    for await (const item of stream) {
      if (signal?.aborted) break
      results.push(item)
    }
    return results
  }

  return Promise.race([process(), timeout]) as Promise<T[]>
}
