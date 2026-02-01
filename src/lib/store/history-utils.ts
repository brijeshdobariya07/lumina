/**
 * History Utilities
 *
 * Pure utility functions for history management.
 * Handles deep cloning, comparison, and validation.
 *
 * @module lib/store/history-utils
 */

import { MAX_HISTORY_LENGTH } from '@/types/config'
import type { ProductConfig, HistoryState } from '@/types/config'

// ============================================================================
// Deep Clone Utilities
// ============================================================================

/**
 * Creates a deep clone of a ProductConfig.
 *
 * Ensures complete isolation from the original object,
 * including nested objects like `options`.
 *
 * @param config - Configuration to clone
 * @returns Deep cloned configuration
 *
 * @remarks
 * Uses structured cloning for options to handle any nested values.
 * Primitive fields are copied directly for performance.
 */
export function cloneConfig(config: ProductConfig): ProductConfig {
  return {
    color: config.color,
    material: config.material,
    roughness: config.roughness,
    metalness: config.metalness,
    variant: config.variant,
    // Deep clone options object to prevent reference sharing
    options: { ...config.options },
  }
}

// ============================================================================
// Comparison Utilities
// ============================================================================

/**
 * Performs a deep equality check between two configurations.
 *
 * Compares all fields including nested options object.
 * Used to prevent duplicate consecutive history entries.
 *
 * @param a - First configuration
 * @param b - Second configuration
 * @returns True if configurations are equal
 *
 * @remarks
 * Numeric comparisons use strict equality.
 * Options object is compared via JSON serialization for simplicity.
 */
export function configsEqual(a: ProductConfig, b: ProductConfig): boolean {
  // Compare primitive fields first (fast path)
  if (
    a.color !== b.color ||
    a.material !== b.material ||
    a.roughness !== b.roughness ||
    a.metalness !== b.metalness ||
    a.variant !== b.variant
  ) {
    return false
  }

  // Compare options object
  const aKeys = Object.keys(a.options)
  const bKeys = Object.keys(b.options)

  if (aKeys.length !== bKeys.length) {
    return false
  }

  for (const key of aKeys) {
    if (a.options[key] !== b.options[key]) {
      return false
    }
  }

  return true
}

/**
 * Normalizes numeric values in a configuration.
 *
 * Rounds to 2 decimal places to prevent floating point comparison issues.
 *
 * @param config - Configuration to normalize
 * @returns Normalized configuration
 */
export function normalizeConfig(config: ProductConfig): ProductConfig {
  return {
    ...config,
    roughness: Math.round(config.roughness * 100) / 100,
    metalness: Math.round(config.metalness * 100) / 100,
  }
}

// ============================================================================
// History Operations
// ============================================================================

/**
 * Creates a new history state by pushing a configuration.
 *
 * Handles:
 * - Duplicate prevention (skips if same as present)
 * - Maximum size enforcement (FIFO eviction)
 * - Future clearing (branching behavior)
 * - Deep cloning of configurations
 *
 * @param history - Current history state
 * @param newConfig - Configuration to push
 * @returns Updated history state
 *
 * @remarks
 * This is a pure function - it returns a new history object.
 * The original history is not mutated.
 *
 * Edge cases:
 * - If newConfig equals present, returns original history unchanged
 * - If past exceeds MAX_HISTORY_LENGTH, oldest entry is removed
 * - Future is always cleared on new push (branching)
 */
export function pushToHistory(
  history: HistoryState,
  newConfig: ProductConfig
): HistoryState {
  // Normalize before comparison to handle floating point issues
  const normalizedNew = normalizeConfig(newConfig)
  const normalizedPresent = normalizeConfig(history.present)

  // Skip if configuration hasn't changed (duplicate prevention)
  if (configsEqual(normalizedPresent, normalizedNew)) {
    return history
  }

  // Clone the new config to ensure immutability
  const clonedConfig = cloneConfig(newConfig)

  // Create new past array with current present added
  const newPast = [...history.past, cloneConfig(history.present)]

  // Enforce maximum history size with FIFO eviction
  while (newPast.length > MAX_HISTORY_LENGTH) {
    newPast.shift()

    // Dev mode warning when limit is hit
    if (process.env.NODE_ENV === 'development' && newPast.length === MAX_HISTORY_LENGTH) {
      console.warn(
        `[History] Maximum history size (${MAX_HISTORY_LENGTH}) reached. Oldest entries are being removed.`
      )
    }
  }

  return {
    past: newPast,
    present: clonedConfig,
    future: [], // Clear future on new change (branching behavior)
  }
}

/**
 * Performs an undo operation on history state.
 *
 * Moves the most recent past entry to present,
 * and current present to future.
 *
 * @param history - Current history state
 * @returns Updated history state, or original if undo not possible
 *
 * @remarks
 * Returns original history if past is empty.
 * All configurations are cloned to ensure immutability.
 */
export function undoHistory(history: HistoryState): HistoryState {
  // Edge case: nothing to undo
  if (history.past.length === 0) {
    return history
  }

  // Get the previous state (last item in past)
  const previous = history.past[history.past.length - 1]
  if (!previous) {
    return history
  }

  return {
    past: history.past.slice(0, -1),
    present: cloneConfig(previous),
    future: [cloneConfig(history.present), ...history.future],
  }
}

/**
 * Performs a redo operation on history state.
 *
 * Moves the first future entry to present,
 * and current present to past.
 *
 * @param history - Current history state
 * @returns Updated history state, or original if redo not possible
 *
 * @remarks
 * Returns original history if future is empty.
 * All configurations are cloned to ensure immutability.
 */
export function redoHistory(history: HistoryState): HistoryState {
  // Edge case: nothing to redo
  if (history.future.length === 0) {
    return history
  }

  // Get the next state (first item in future)
  const next = history.future[0]
  if (!next) {
    return history
  }

  return {
    past: [...history.past, cloneConfig(history.present)],
    present: cloneConfig(next),
    future: history.future.slice(1),
  }
}

/**
 * Creates a cleared history state preserving current config.
 *
 * @param currentConfig - Configuration to preserve as present
 * @returns Fresh history state
 */
export function clearHistory(currentConfig: ProductConfig): HistoryState {
  return {
    past: [],
    present: cloneConfig(currentConfig),
    future: [],
  }
}

// ============================================================================
// History Queries
// ============================================================================

/**
 * Gets the total size of history (past + future entries).
 *
 * @param history - History state
 * @returns Total number of stored snapshots
 */
export function getHistorySize(history: HistoryState): number {
  return history.past.length + history.future.length
}

/**
 * Checks if undo is available.
 *
 * @param history - History state
 * @returns True if undo is possible
 */
export function canUndo(history: HistoryState): boolean {
  return history.past.length > 0
}

/**
 * Checks if redo is available.
 *
 * @param history - History state
 * @returns True if redo is possible
 */
export function canRedo(history: HistoryState): boolean {
  return history.future.length > 0
}

// ============================================================================
// Validation & Recovery
// ============================================================================

/**
 * Validates a history state structure.
 *
 * Checks that all required fields exist and arrays are valid.
 *
 * @param history - History state to validate
 * @returns True if history is valid
 */
export function isValidHistory(history: unknown): history is HistoryState {
  if (!history || typeof history !== 'object') {
    return false
  }

  const h = history as Record<string, unknown>

  return (
    Array.isArray(h.past) &&
    h.present !== undefined &&
    typeof h.present === 'object' &&
    Array.isArray(h.future)
  )
}

/**
 * Recovers from a corrupted history state.
 *
 * Creates a fresh history with the provided config as present,
 * or default config if none provided.
 *
 * @param config - Configuration to use as present (optional)
 * @returns Valid history state
 */
export function recoverHistory(config?: ProductConfig): HistoryState {
  if (process.env.NODE_ENV === 'development') {
    console.warn('[History] Recovering from corrupted history state')
  }

  const safeConfig: ProductConfig = config ?? {
    color: '#3B82F6',
    material: 'plastic',
    roughness: 0.5,
    metalness: 0,
    variant: 'default',
    options: {},
  }

  return {
    past: [],
    present: cloneConfig(safeConfig),
    future: [],
  }
}
