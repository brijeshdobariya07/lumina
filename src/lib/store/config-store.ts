'use client'

/**
 * Configuration Store
 *
 * Centralized client-side state management for product configuration,
 * UI state, and history (undo/redo).
 *
 * @module lib/store/config-store
 */

import { create } from 'zustand'
import { subscribeWithSelector, devtools } from 'zustand/middleware'

import {
  DEFAULT_CONFIG,
  DEFAULT_UI_STATE,
  MAX_HISTORY_LENGTH,
} from '@/types/config'
import type {
  ProductConfig,
  PartialProductConfig,
  UIState,
  HistoryState,
  MaterialType,
  PanelType,
  ConfigStore,
} from '@/types/config'

// ============================================================================
// Initial State
// ============================================================================

/**
 * Creates the initial history state with default configuration.
 */
function createInitialHistory(): HistoryState {
  return {
    past: [],
    present: { ...DEFAULT_CONFIG },
    future: [],
  }
}

/**
 * Creates the initial UI state.
 */
function createInitialUIState(): UIState {
  return { ...DEFAULT_UI_STATE }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Clamps a number to a specified range.
 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Checks if two configurations are equal (shallow comparison).
 */
function configsEqual(a: ProductConfig, b: ProductConfig): boolean {
  return (
    a.color === b.color &&
    a.material === b.material &&
    a.roughness === b.roughness &&
    a.metalness === b.metalness &&
    a.variant === b.variant &&
    JSON.stringify(a.options) === JSON.stringify(b.options)
  )
}

/**
 * Pushes a new state to history, handling max length and duplicate prevention.
 */
function pushToHistory(history: HistoryState, newConfig: ProductConfig): HistoryState {
  // Don't push if config hasn't changed
  if (configsEqual(history.present, newConfig)) {
    return history
  }

  const newPast = [...history.past, history.present]

  // Limit history size
  if (newPast.length > MAX_HISTORY_LENGTH) {
    newPast.shift()
  }

  return {
    past: newPast,
    present: newConfig,
    future: [], // Clear future on new change (branching)
  }
}

// ============================================================================
// Store Implementation
// ============================================================================

/**
 * Main configuration store hook.
 *
 * Provides access to configuration state, UI state, history,
 * and all associated actions.
 *
 * @example
 * // In a client component
 * const color = useConfigStore((state) => state.config.color)
 * const setColor = useConfigStore((state) => state.setColor)
 */
export const useConfigStore = create<ConfigStore>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      // ========================================================================
      // State
      // ========================================================================

      config: { ...DEFAULT_CONFIG },
      ui: createInitialUIState(),
      history: createInitialHistory(),

      // ========================================================================
      // Configuration Actions
      // ========================================================================

      setColor: (color: string) => {
        set(
          (state) => {
            const newConfig = { ...state.config, color }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setColor'
        )
      },

      setMaterial: (material: MaterialType) => {
        set(
          (state) => {
            // Auto-adjust material properties based on material type
            let metalness = state.config.metalness
            let roughness = state.config.roughness

            if (material === 'metal') {
              metalness = 1
              roughness = 0.2
            } else if (material === 'glass') {
              metalness = 0
              roughness = 0.05
            } else if (material === 'fabric') {
              metalness = 0
              roughness = 0.9
            } else if (material === 'wood') {
              metalness = 0
              roughness = 0.8
            } else if (material === 'ceramic') {
              metalness = 0
              roughness = 0.3
            } else {
              // plastic
              metalness = 0
              roughness = 0.4
            }

            const newConfig = {
              ...state.config,
              material,
              metalness,
              roughness,
            }

            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setMaterial'
        )
      },

      setRoughness: (roughness: number) => {
        const clampedValue = clamp(roughness, 0, 1)
        set(
          (state) => {
            const newConfig = { ...state.config, roughness: clampedValue }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setRoughness'
        )
      },

      setMetalness: (metalness: number) => {
        const clampedValue = clamp(metalness, 0, 1)
        set(
          (state) => {
            const newConfig = { ...state.config, metalness: clampedValue }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setMetalness'
        )
      },

      setVariant: (variant: string) => {
        set(
          (state) => {
            const newConfig = { ...state.config, variant }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setVariant'
        )
      },

      toggleOption: (option: string) => {
        set(
          (state) => {
            const currentValue = state.config.options[option] ?? false
            const newConfig = {
              ...state.config,
              options: {
                ...state.config.options,
                [option]: !currentValue,
              },
            }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'toggleOption'
        )
      },

      applyConfig: (partial: PartialProductConfig) => {
        set(
          (state) => {
            // Validate numeric ranges if provided
            const validatedPartial = { ...partial }
            if (validatedPartial.roughness !== undefined) {
              validatedPartial.roughness = clamp(validatedPartial.roughness, 0, 1)
            }
            if (validatedPartial.metalness !== undefined) {
              validatedPartial.metalness = clamp(validatedPartial.metalness, 0, 1)
            }

            const newConfig = { ...state.config, ...validatedPartial }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'applyConfig'
        )
      },

      resetConfig: () => {
        set(
          (state) => {
            const newConfig = { ...DEFAULT_CONFIG }
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'resetConfig'
        )
      },

      // ========================================================================
      // UI Actions
      // ========================================================================

      selectPart: (part: string | null) => {
        set({ ui: { ...get().ui, selectedPart: part } }, undefined, 'selectPart')
      },

      hoverPart: (part: string | null) => {
        set({ ui: { ...get().ui, hoveredPart: part } }, undefined, 'hoverPart')
      },

      togglePanel: (panel: PanelType) => {
        set(
          (state) => ({
            ui: {
              ...state.ui,
              panelOpen: state.ui.panelOpen === panel ? null : panel,
            },
          }),
          undefined,
          'togglePanel'
        )
      },

      setLoading: (isLoading: boolean) => {
        set({ ui: { ...get().ui, isLoading } }, undefined, 'setLoading')
      },

      setError: (error: string | null) => {
        set({ ui: { ...get().ui, error } }, undefined, 'setError')
      },

      // ========================================================================
      // History Actions
      // ========================================================================

      undo: () => {
        set(
          (state) => {
            if (state.history.past.length === 0) {
              return state
            }

            const previous = state.history.past[state.history.past.length - 1]
            if (!previous) return state

            const newPast = state.history.past.slice(0, -1)

            return {
              config: previous,
              history: {
                past: newPast,
                present: previous,
                future: [state.history.present, ...state.history.future],
              },
            }
          },
          undefined,
          'undo'
        )
      },

      redo: () => {
        set(
          (state) => {
            if (state.history.future.length === 0) {
              return state
            }

            const next = state.history.future[0]
            if (!next) return state

            const newFuture = state.history.future.slice(1)

            return {
              config: next,
              history: {
                past: [...state.history.past, state.history.present],
                present: next,
                future: newFuture,
              },
            }
          },
          undefined,
          'redo'
        )
      },

      canUndo: () => {
        return get().history.past.length > 0
      },

      canRedo: () => {
        return get().history.future.length > 0
      },

      clearHistory: () => {
        set(
          (state) => ({
            history: {
              past: [],
              present: state.config,
              future: [],
            },
          }),
          undefined,
          'clearHistory'
        )
      },
    })),
    {
      name: 'lumina-config-store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
)

// ============================================================================
// Store Utilities
// ============================================================================

/**
 * Resets the entire store to initial state.
 * Useful for testing and development.
 */
export function resetStore(): void {
  useConfigStore.setState({
    config: { ...DEFAULT_CONFIG },
    ui: createInitialUIState(),
    history: createInitialHistory(),
  })
}

/**
 * Gets the current store state snapshot.
 * Useful for debugging and testing.
 */
export function getStoreSnapshot(): {
  config: ProductConfig
  ui: UIState
  history: HistoryState
} {
  const state = useConfigStore.getState()
  return {
    config: state.config,
    ui: state.ui,
    history: state.history,
  }
}
