/**
 * AI Streaming Hook
 *
 * React hook for consuming streaming AI configuration updates.
 * Integrates with Zustand store for state management.
 *
 * @module lib/hooks/use-ai-stream
 *
 * @remarks
 * Hook Features:
 * - Automatic stream lifecycle management
 * - Debounced state updates
 * - Cancellation on unmount
 * - Error handling with recovery
 * - Loading state tracking
 *
 * @example
 * const { generate, cancel, isStreaming, error } = useAIStream({
 *   onComplete: (config) => console.log('Done:', config),
 * });
 *
 * // Trigger generation
 * await generate('Make it blue');
 *
 * // Cancel if needed
 * cancel();
 */

'use client'

import { useCallback, useRef, useState, useEffect } from 'react'
import { generateConfigurationStream, type GenerateConfigInput } from '@/lib/actions/ai'
import {
  StreamManager,
  type StreamState,
  type StreamController,
  STREAM_DEFAULTS,
} from '@/lib/ai/streaming'
import { useConfigStore } from '@/lib/store/config-store'
import type { PartialProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Options for the AI streaming hook.
 */
export interface UseAIStreamOptions {
  /** Debounce delay for state updates (ms) */
  debounceMs?: number
  /** Timeout for stream (ms) */
  timeoutMs?: number
  /** Callback when partial config received */
  onPartial?: (config: PartialProductConfig) => void
  /** Callback when stream completes */
  onComplete?: (config: PartialProductConfig) => void
  /** Callback when error occurs */
  onError?: (error: Error) => void
  /** Callback when state changes */
  onStateChange?: (state: StreamState) => void
  /** Whether to auto-apply to store */
  autoApply?: boolean
}

/**
 * Return type for the AI streaming hook.
 */
export interface UseAIStreamReturn {
  /** Trigger generation with a message */
  generate: (message: string) => Promise<void>
  /** Cancel current stream */
  cancel: () => void
  /** Current stream state */
  state: StreamState
  /** Whether currently streaming */
  isStreaming: boolean
  /** Whether connecting */
  isConnecting: boolean
  /** Current error (if any) */
  error: Error | null
  /** Last partial config received */
  partialConfig: PartialProductConfig | null
  /** Stream controller for advanced control */
  controller: StreamController | null
}

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * React hook for streaming AI configuration generation.
 *
 * Manages stream lifecycle, state updates, and cleanup automatically.
 *
 * @param options - Hook configuration options
 * @returns Stream control interface
 *
 * @example
 * function ConfigChat() {
 *   const { generate, isStreaming, error } = useAIStream({
 *     onComplete: (config) => toast.success('Configuration updated!'),
 *   });
 *
 *   const handleSubmit = async (message: string) => {
 *     await generate(message);
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       <input disabled={isStreaming} />
 *       {error && <p>{error.message}</p>}
 *     </form>
 *   );
 * }
 */
export function useAIStream(options: UseAIStreamOptions = {}): UseAIStreamReturn {
  const {
    debounceMs = STREAM_DEFAULTS.DEBOUNCE_MS,
    timeoutMs = STREAM_DEFAULTS.TIMEOUT_MS,
    onPartial,
    onComplete,
    onError,
    onStateChange,
    autoApply = true,
  } = options

  // State
  const [state, setState] = useState<StreamState>('idle')
  const [error, setError] = useState<Error | null>(null)
  const [partialConfig, setPartialConfig] = useState<PartialProductConfig | null>(null)

  // Refs
  const managerRef = useRef<StreamManager | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Store access
  const config = useConfigStore((s) => s.config)
  const applyConfig = useConfigStore((s) => s.applyConfig)

  // Handle state changes
  const handleStateChange = useCallback(
    (newState: StreamState) => {
      setState(newState)
      onStateChange?.(newState)
    },
    [onStateChange]
  )

  // Handle partial updates
  const handlePartial = useCallback(
    (partial: PartialProductConfig) => {
      setPartialConfig(partial)

      // Auto-apply to store if enabled
      if (autoApply) {
        applyConfig(partial)
      }

      onPartial?.(partial)
    },
    [autoApply, applyConfig, onPartial]
  )

  // Handle completion
  const handleComplete = useCallback(
    (finalConfig: PartialProductConfig) => {
      setPartialConfig(finalConfig)
      setError(null)

      // Ensure final config is applied
      if (autoApply) {
        applyConfig(finalConfig)
      }

      onComplete?.(finalConfig)
    },
    [autoApply, applyConfig, onComplete]
  )

  // Handle errors
  const handleError = useCallback(
    (err: Error) => {
      setError(err)
      onError?.(err)
    },
    [onError]
  )

  // Generate configuration
  const generate = useCallback(
    async (message: string): Promise<void> => {
      // Cancel any existing stream
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }

      // Reset state
      setError(null)
      setPartialConfig(null)

      // Create new abort controller
      abortControllerRef.current = new AbortController()

      // Create stream manager
      const manager = new StreamManager({
        debounceMs,
        timeoutMs,
        onPartial: handlePartial,
        onComplete: handleComplete,
        onError: handleError,
        onStateChange: handleStateChange,
      })

      managerRef.current = manager

      try {
        // Get current config for context
        const input: GenerateConfigInput = {
          message,
          currentConfig: config,
        }

        // Start streaming
        const result = await generateConfigurationStream(input)

        if (!result.success || !result.stream) {
          throw new Error(result.error || 'Failed to start stream')
        }

        // Process stream
        await manager.start(result.stream, abortControllerRef.current.signal)
      } catch (err) {
        // Only handle if not aborted
        if (err instanceof Error && err.name !== 'AbortError') {
          handleError(err)
        }
      } finally {
        managerRef.current = null
      }
    },
    [config, debounceMs, timeoutMs, handlePartial, handleComplete, handleError, handleStateChange]
  )

  // Cancel stream
  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    if (managerRef.current) {
      managerRef.current.abort()
      managerRef.current = null
    }

    setState('cancelled')
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      if (managerRef.current) {
        managerRef.current.abort()
      }
    }
  }, [])

  // Get controller
  const controller = managerRef.current?.getController() ?? null

  return {
    generate,
    cancel,
    state,
    isStreaming: state === 'streaming',
    isConnecting: state === 'connecting',
    error,
    partialConfig,
    controller,
  }
}

// ============================================================================
// Simplified Hooks
// ============================================================================

/**
 * Simplified hook for one-off generation without streaming UI.
 *
 * @param onComplete - Callback when complete
 * @returns Generate function and loading state
 */
export function useAIGenerate(
  onComplete?: (config: PartialProductConfig) => void
): {
  generate: (message: string) => Promise<void>
  isLoading: boolean
  error: Error | null
} {
  const options: UseAIStreamOptions = {
    autoApply: true,
  }

  // Only add onComplete if defined
  if (onComplete) {
    options.onComplete = onComplete
  }

  const { generate, isStreaming, isConnecting, error } = useAIStream(options)

  return {
    generate,
    isLoading: isStreaming || isConnecting,
    error,
  }
}
