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

import { DEFAULT_CONFIG, DEFAULT_UI_STATE } from '@/types/config'
import type {
  ProductConfig,
  PartialProductConfig,
  UIState,
  HistoryState,
  MaterialType,
  PanelType,
  ConfigStore,
} from '@/types/config'
import {
  cloneConfig,
  pushToHistory,
  undoHistory,
  redoHistory,
  clearHistory as clearHistoryUtil,
  canUndo as canUndoUtil,
  canRedo as canRedoUtil,
  getHistorySize as getHistorySizeUtil,
  isValidHistory,
  recoverHistory,
} from './history-utils'

// ============================================================================
// Initial State
// ============================================================================

/**
 * Creates the initial history state with default configuration.
 * Uses deep clone to ensure isolation.
 */
function createInitialHistory(): HistoryState {
  return {
    past: [],
    present: cloneConfig(DEFAULT_CONFIG),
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
 * @param value - Value to clamp
 * @param min - Minimum value
 * @param max - Maximum value
 * @returns Clamped value
 */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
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
 * History System Architecture:
 * - past: Array of previous configurations (for undo)
 * - present: Current active configuration
 * - future: Array of undone configurations (for redo)
 *
 * Branching Behavior:
 * When a new change occurs after undo operations, the future
 * stack is cleared, creating a new branch in history.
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

      config: cloneConfig(DEFAULT_CONFIG),
      ui: createInitialUIState(),
      history: createInitialHistory(),

      // ========================================================================
      // Configuration Actions
      // ========================================================================

      /**
       * Sets the product color.
       * Creates a history snapshot for undo support.
       */
      setColor: (color: string) => {
        set(
          (state) => {
            const newConfig = cloneConfig({ ...state.config, color })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setColor'
        )
      },

      /**
       * Sets the material type.
       * Auto-adjusts roughness and metalness based on material presets.
       * Creates a history snapshot for undo support.
       */
      setMaterial: (material: MaterialType) => {
        set(
          (state) => {
            // Auto-adjust material properties based on material type
            // These presets provide sensible defaults for each material
            let metalness: number
            let roughness: number

            switch (material) {
              case 'metal':
                metalness = 1
                roughness = 0.2
                break
              case 'glass':
                metalness = 0
                roughness = 0.05
                break
              case 'fabric':
                metalness = 0
                roughness = 0.9
                break
              case 'wood':
                metalness = 0
                roughness = 0.8
                break
              case 'ceramic':
                metalness = 0
                roughness = 0.3
                break
              case 'plastic':
              default:
                metalness = 0
                roughness = 0.4
                break
            }

            const newConfig = cloneConfig({
              ...state.config,
              material,
              metalness,
              roughness,
            })

            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setMaterial'
        )
      },

      /**
       * Sets the surface roughness (0-1).
       * Value is clamped to valid range.
       */
      setRoughness: (roughness: number) => {
        const clampedValue = clamp(roughness, 0, 1)
        set(
          (state) => {
            const newConfig = cloneConfig({ ...state.config, roughness: clampedValue })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setRoughness'
        )
      },

      /**
       * Sets the metalness value (0-1).
       * Value is clamped to valid range.
       */
      setMetalness: (metalness: number) => {
        const clampedValue = clamp(metalness, 0, 1)
        set(
          (state) => {
            const newConfig = cloneConfig({ ...state.config, metalness: clampedValue })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setMetalness'
        )
      },

      /**
       * Sets the product variant.
       */
      setVariant: (variant: string) => {
        set(
          (state) => {
            const newConfig = cloneConfig({ ...state.config, variant })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'setVariant'
        )
      },

      /**
       * Toggles a product option on/off.
       */
      toggleOption: (option: string) => {
        set(
          (state) => {
            const currentValue = state.config.options[option] ?? false
            const newConfig = cloneConfig({
              ...state.config,
              options: {
                ...state.config.options,
                [option]: !currentValue,
              },
            })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'toggleOption'
        )
      },

      /**
       * Applies a partial configuration update.
       * Used for AI-generated configs and batch updates.
       * Creates a single history snapshot regardless of how many fields change.
       */
      applyConfig: (partial: PartialProductConfig) => {
        set(
          (state) => {
            // Validate and clamp numeric ranges
            const validatedPartial = { ...partial }
            if (validatedPartial.roughness !== undefined) {
              validatedPartial.roughness = clamp(validatedPartial.roughness, 0, 1)
            }
            if (validatedPartial.metalness !== undefined) {
              validatedPartial.metalness = clamp(validatedPartial.metalness, 0, 1)
            }

            const newConfig = cloneConfig({ ...state.config, ...validatedPartial })
            return {
              config: newConfig,
              history: pushToHistory(state.history, newConfig),
            }
          },
          undefined,
          'applyConfig'
        )
      },

      /**
       * Resets configuration to default values.
       * Creates a history snapshot so the reset can be undone.
       */
      resetConfig: () => {
        set(
          (state) => {
            const newConfig = cloneConfig(DEFAULT_CONFIG)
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

      /**
       * Sets the currently selected product part.
       * Does not affect history (UI-only state).
       */
      selectPart: (part: string | null) => {
        set({ ui: { ...get().ui, selectedPart: part } }, undefined, 'selectPart')
      },

      /**
       * Sets the currently hovered product part.
       * Does not affect history (UI-only state).
       */
      hoverPart: (part: string | null) => {
        set({ ui: { ...get().ui, hoveredPart: part } }, undefined, 'hoverPart')
      },

      /**
       * Toggles a panel's open state.
       * Closes the panel if already open, opens it otherwise.
       */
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

      /**
       * Sets the global loading state.
       */
      setLoading: (isLoading: boolean) => {
        set({ ui: { ...get().ui, isLoading } }, undefined, 'setLoading')
      },

      /**
       * Sets or clears the error message.
       */
      setError: (error: string | null) => {
        set({ ui: { ...get().ui, error } }, undefined, 'setError')
      },

      // ========================================================================
      // History Actions
      // ========================================================================

      /**
       * Undoes the last configuration change.
       *
       * Moves the most recent past state to present,
       * and current present to future (for redo).
       *
       * No-op if history is empty.
       */
      undo: () => {
        set(
          (state) => {
            // Validate history state before operating
            if (!isValidHistory(state.history)) {
              if (process.env.NODE_ENV === 'development') {
                console.error('[History] Invalid history state detected in undo')
              }
              return { history: recoverHistory(state.config) }
            }

            const newHistory = undoHistory(state.history)

            // If history didn't change, nothing to undo
            if (newHistory === state.history) {
              return state
            }

            return {
              config: newHistory.present,
              history: newHistory,
            }
          },
          undefined,
          'undo'
        )
      },

      /**
       * Redoes the last undone configuration change.
       *
       * Moves the first future state to present,
       * and current present to past.
       *
       * No-op if no future states exist.
       */
      redo: () => {
        set(
          (state) => {
            // Validate history state before operating
            if (!isValidHistory(state.history)) {
              if (process.env.NODE_ENV === 'development') {
                console.error('[History] Invalid history state detected in redo')
              }
              return { history: recoverHistory(state.config) }
            }

            const newHistory = redoHistory(state.history)

            // If history didn't change, nothing to redo
            if (newHistory === state.history) {
              return state
            }

            return {
              config: newHistory.present,
              history: newHistory,
            }
          },
          undefined,
          'redo'
        )
      },

      /**
       * Checks if undo is available.
       * @returns True if there are past states to undo
       */
      canUndo: () => {
        return canUndoUtil(get().history)
      },

      /**
       * Checks if redo is available.
       * @returns True if there are future states to redo
       */
      canRedo: () => {
        return canRedoUtil(get().history)
      },

      /**
       * Clears all history (past and future).
       * Current configuration is preserved as the new present.
       */
      clearHistory: () => {
        set(
          (state) => ({
            history: clearHistoryUtil(state.config),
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
    config: cloneConfig(DEFAULT_CONFIG),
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

/**
 * Gets the current history size (past + future entries).
 * @returns Total number of stored history snapshots
 */
export function getHistorySize(): number {
  return getHistorySizeUtil(useConfigStore.getState().history)
}
