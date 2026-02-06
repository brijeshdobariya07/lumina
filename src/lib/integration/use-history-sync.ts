/**
 * History Synchronization Integration Hook
 *
 * Ensures undo/redo operations propagate to all connected systems.
 * Monitors history state changes and triggers cross-system updates.
 *
 * @module lib/integration/use-history-sync
 *
 * @remarks
 * When undo/redo occurs, the following must update:
 * 1. UI controls (via store subscription - automatic)
 * 2. 3D view (via store selectors - automatic)
 * 3. URL (via useUrlStateSync - automatic)
 * 4. AI context (via callback notification)
 *
 * This hook monitors history changes and provides:
 * - Change notification callbacks
 * - Dev mode logging with state snapshots
 * - History state inspection
 *
 * Rules:
 * - No stale UI state after undo/redo
 * - No duplicated history snapshots
 * - AI context always reflects current config
 *
 * @example
 * useHistorySync({
 *   onHistoryChange: (type, config) => {
 *     updateAIContext(config);
 *   },
 * });
 */

'use client'

import { useEffect, useRef, useCallback } from 'react'
import { useConfigStore } from '@/lib/store/config-store'
import type { ProductConfig, HistoryState } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Type of history change.
 */
export type HistoryChangeType = 'undo' | 'redo' | 'push' | 'clear'

/**
 * History sync options.
 */
export interface UseHistorySyncOptions {
  /** Callback when history changes (undo/redo/push) */
  onHistoryChange?: (type: HistoryChangeType, config: ProductConfig) => void
  /** Enable development mode logging */
  enableDevLogging?: boolean
}

/**
 * History sync return type.
 */
export interface UseHistorySyncReturn {
  /** Get current history state snapshot */
  getSnapshot: () => HistorySnapshot
}

/**
 * History state snapshot for debugging.
 */
export interface HistorySnapshot {
  /** Number of undo steps available */
  pastLength: number
  /** Number of redo steps available */
  futureLength: number
  /** Current config (present) */
  currentConfig: ProductConfig
  /** Whether undo is available */
  canUndo: boolean
  /** Whether redo is available */
  canRedo: boolean
}

// ============================================================================
// Constants
// ============================================================================

/** Dev mode logging prefix */
const LOG_PREFIX = '[History Sync]'

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * History synchronization hook.
 *
 * Monitors history state and notifies when undo/redo occurs,
 * ensuring all systems stay synchronized.
 *
 * @param options - Sync configuration
 * @returns History sync interface
 */
export function useHistorySync(options: UseHistorySyncOptions = {}): UseHistorySyncReturn {
  const {
    onHistoryChange,
    enableDevLogging = process.env.NODE_ENV === 'development',
  } = options

  // Track previous history state for change detection
  const prevHistoryRef = useRef<HistoryState | null>(null)

  // Subscribe to history changes
  useEffect(() => {
    const unsubscribe = useConfigStore.subscribe(
      (state) => state.history,
      (history, previousHistory) => {
        // Skip if same reference
        if (history === previousHistory) return

        // Detect change type
        const changeType = detectHistoryChangeType(previousHistory, history)

        if (enableDevLogging) {
          console.warn(`${LOG_PREFIX} History change: ${changeType}`, {
            past: history.past.length,
            future: history.future.length,
          })
        }

        // Notify listener with change type and current config
        onHistoryChange?.(changeType, history.present)

        prevHistoryRef.current = history
      },
      { fireImmediately: false }
    )

    // Initialize ref
    prevHistoryRef.current = useConfigStore.getState().history

    return unsubscribe
  }, [onHistoryChange, enableDevLogging])

  // Get snapshot
  const getSnapshot = useCallback((): HistorySnapshot => {
    const { history } = useConfigStore.getState()
    return {
      pastLength: history.past.length,
      futureLength: history.future.length,
      currentConfig: history.present,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
    }
  }, [])

  return { getSnapshot }
}

// ============================================================================
// Change Detection
// ============================================================================

/**
 * Detects the type of history change by comparing previous and current state.
 *
 * @param prev - Previous history state
 * @param curr - Current history state
 * @returns Detected change type
 */
function detectHistoryChangeType(
  prev: HistoryState,
  curr: HistoryState
): HistoryChangeType {
  // Undo: past shrinks, future grows
  if (curr.past.length < prev.past.length && curr.future.length > prev.future.length) {
    return 'undo'
  }

  // Redo: past grows, future shrinks
  if (curr.past.length > prev.past.length && curr.future.length < prev.future.length) {
    return 'redo'
  }

  // Clear: both empty
  if (curr.past.length === 0 && curr.future.length === 0 && prev.past.length > 0) {
    return 'clear'
  }

  // Default: new change pushed
  return 'push'
}
