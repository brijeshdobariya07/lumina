/**
 * AI Bridge Integration Hook
 *
 * Central bridge between the AI pipeline and application systems.
 * Coordinates AI generation with store updates, concurrency control,
 * and error feedback routing.
 *
 * @module lib/integration/use-ai-bridge
 *
 * @remarks
 * Data Flow:
 * User Message -> AI Bridge -> AI Stream -> Validation -> Store -> 3D
 *
 * Concurrency Rules:
 * - One active AI job at a time (lock-based)
 * - Manual edits during AI processing cancel the AI job
 * - Serialized mutations prevent race conditions
 *
 * Context Management:
 * - Tracks last user intent
 * - Includes current config in AI requests
 * - Updates on manual edits, undo/redo, URL restores
 *
 * Error Routing:
 * - AI errors -> toast notifications
 * - Validation errors -> toast notifications
 * - Network errors -> banner notifications
 *
 * @example
 * const { processMessage, cancelProcessing, isLocked } = useAIBridge({
 *   onError: (err) => showToast({ message: err.message, type: 'error' }),
 * });
 */

'use client'

import { useCallback, useRef, useState } from 'react'
import { useAIStream, type UseAIStreamOptions } from '@/lib/hooks/use-ai-stream'
import { useConfigStore } from '@/lib/store/config-store'
import type { PartialProductConfig, ProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * AI context snapshot for tracking state across interactions.
 */
export interface AIContext {
  /** Last user message sent to AI */
  lastMessage: string | null
  /** Config snapshot at time of last AI request */
  lastRequestConfig: ProductConfig | null
  /** Whether an AI job is currently active */
  isLocked: boolean
}

/**
 * Options for the AI bridge hook.
 */
export interface UseAIBridgeOptions {
  /** Callback when a config is successfully applied from AI */
  onConfigApplied?: (config: PartialProductConfig) => void
  /** Callback when an AI error occurs */
  onError?: (error: Error) => void
  /** Callback when lock state changes */
  onLockChange?: (locked: boolean) => void
}

/**
 * Return type for the AI bridge hook.
 */
export interface UseAIBridgeReturn {
  /** Process a user message through the AI pipeline */
  processMessage: (message: string) => Promise<void>
  /** Cancel any active AI processing */
  cancelProcessing: () => void
  /** Whether AI is currently locked (processing) */
  isLocked: boolean
  /** Whether AI is streaming response */
  isStreaming: boolean
  /** Whether AI is connecting */
  isConnecting: boolean
  /** Current AI error (if any) */
  error: Error | null
  /** Current AI context */
  aiContext: AIContext
  /** Notify bridge that a manual edit occurred (cancels AI if active) */
  notifyManualEdit: () => void
}

// ============================================================================
// Constants
// ============================================================================

/** Dev mode logging prefix */
const LOG_PREFIX = '[AI Bridge]'

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * Central AI bridge hook for system integration.
 *
 * Manages concurrency, context, and error routing for AI interactions.
 * Should be used once at the integration layer (page level).
 *
 * @param options - Bridge configuration
 * @returns Bridge control interface
 */
export function useAIBridge(options: UseAIBridgeOptions = {}): UseAIBridgeReturn {
  const {
    onConfigApplied,
    onError,
    onLockChange,
  } = options

  // Lock state
  const [isLocked, setIsLocked] = useState(false)
  const lockRef = useRef(false)

  // AI context tracking
  const [aiContext, setAIContext] = useState<AIContext>({
    lastMessage: null,
    lastRequestConfig: null,
    isLocked: false,
  })

  // Store access for loading/error states
  const setLoading = useConfigStore((s) => s.setLoading)
  const setStoreError = useConfigStore((s) => s.setError)

  // Update lock state helper
  const updateLock = useCallback(
    (locked: boolean) => {
      lockRef.current = locked
      setIsLocked(locked)
      setAIContext((prev) => ({ ...prev, isLocked: locked }))
      onLockChange?.(locked)

      if (process.env.NODE_ENV === 'development') {
        console.warn(`${LOG_PREFIX} Lock ${locked ? 'acquired' : 'released'}`)
      }
    },
    [onLockChange]
  )

  // AI stream callbacks
  const handlePartial = useCallback(
    (_config: PartialProductConfig) => {
      // Partial updates are auto-applied by useAIStream
      if (process.env.NODE_ENV === 'development') {
        console.warn(`${LOG_PREFIX} Partial config received`)
      }
    },
    []
  )

  const handleComplete = useCallback(
    (config: PartialProductConfig) => {
      // Release lock
      updateLock(false)
      setLoading(false)
      setStoreError(null)

      onConfigApplied?.(config)

      if (process.env.NODE_ENV === 'development') {
        console.warn(`${LOG_PREFIX} AI generation complete`, config)
      }
    },
    [updateLock, setLoading, setStoreError, onConfigApplied]
  )

  const handleError = useCallback(
    (error: Error) => {
      // Release lock
      updateLock(false)
      setLoading(false)
      setStoreError(error.message)

      onError?.(error)

      if (process.env.NODE_ENV === 'development') {
        console.error(`${LOG_PREFIX} AI error:`, error.message)
      }
    },
    [updateLock, setLoading, setStoreError, onError]
  )

  // Configure AI stream
  const streamOptions: UseAIStreamOptions = {
    onPartial: handlePartial,
    onComplete: handleComplete,
    onError: handleError,
    autoApply: true,
  }

  const {
    generate,
    cancel,
    isStreaming,
    isConnecting,
    error,
  } = useAIStream(streamOptions)

  // Process a user message
  const processMessage = useCallback(
    async (message: string): Promise<void> => {
      // Check lock - prevent concurrent AI jobs
      if (lockRef.current) {
        if (process.env.NODE_ENV === 'development') {
          console.warn(`${LOG_PREFIX} Rejected: AI already processing`)
        }
        return
      }

      // Acquire lock
      updateLock(true)
      setLoading(true)
      setStoreError(null)

      // Update AI context
      const currentConfig = useConfigStore.getState().config
      setAIContext({
        lastMessage: message,
        lastRequestConfig: currentConfig,
        isLocked: true,
      })

      if (process.env.NODE_ENV === 'development') {
        console.warn(`${LOG_PREFIX} Processing message:`, message)
      }

      try {
        await generate(message)
      } catch (err) {
        // Error handled by handleError callback
        if (process.env.NODE_ENV === 'development') {
          console.error(`${LOG_PREFIX} Generation failed:`, err)
        }
      }
    },
    [generate, updateLock, setLoading, setStoreError]
  )

  // Cancel processing
  const cancelProcessing = useCallback(() => {
    if (!lockRef.current) return

    cancel()
    updateLock(false)
    setLoading(false)

    if (process.env.NODE_ENV === 'development') {
      console.warn(`${LOG_PREFIX} Processing cancelled`)
    }
  }, [cancel, updateLock, setLoading])

  // Notify bridge of manual edit (cancels AI if active)
  const notifyManualEdit = useCallback(() => {
    if (lockRef.current) {
      if (process.env.NODE_ENV === 'development') {
        console.warn(`${LOG_PREFIX} Manual edit detected, cancelling AI`)
      }
      cancelProcessing()
    }
  }, [cancelProcessing])

  return {
    processMessage,
    cancelProcessing,
    isLocked,
    isStreaming,
    isConnecting,
    error,
    aiContext,
    notifyManualEdit,
  }
}
