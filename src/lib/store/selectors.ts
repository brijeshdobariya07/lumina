'use client'

/**
 * Selectors & Memoization Layer
 *
 * Provides efficient, memoized access to Zustand store state.
 * Minimizes component re-renders through fine-grained subscriptions.
 *
 * @module lib/store/selectors
 */

import { useShallow } from 'zustand/react/shallow'
import { useConfigStore } from './config-store'
import type {
  ConfigStore,
  ProductConfig,
  UIState,
  HistoryState,
  MaterialType,
  PanelType,
} from '@/types/config'

// ============================================================================
// Primitive Selectors
// ============================================================================

/**
 * Selects the complete product configuration.
 * @param state - Store state
 * @returns Current product configuration
 */
export const selectConfig = (state: ConfigStore): ProductConfig => state.config

/**
 * Selects the current color.
 * @param state - Store state
 * @returns Hex color string
 */
export const selectColor = (state: ConfigStore): string => state.config.color

/**
 * Selects the current material type.
 * @param state - Store state
 * @returns Material type identifier
 */
export const selectMaterial = (state: ConfigStore): MaterialType => state.config.material

/**
 * Selects the current roughness value.
 * @param state - Store state
 * @returns Roughness (0-1)
 */
export const selectRoughness = (state: ConfigStore): number => state.config.roughness

/**
 * Selects the current metalness value.
 * @param state - Store state
 * @returns Metalness (0-1)
 */
export const selectMetalness = (state: ConfigStore): number => state.config.metalness

/**
 * Selects the current variant.
 * @param state - Store state
 * @returns Variant identifier
 */
export const selectVariant = (state: ConfigStore): string => state.config.variant

/**
 * Selects the options record.
 * @param state - Store state
 * @returns Options key-value map
 */
export const selectOptions = (state: ConfigStore): Record<string, boolean> => state.config.options

/**
 * Selects the complete UI state.
 * @param state - Store state
 * @returns Current UI state
 */
export const selectUIState = (state: ConfigStore): UIState => state.ui

/**
 * Selects the loading state.
 * @param state - Store state
 * @returns True if loading
 */
export const selectIsLoading = (state: ConfigStore): boolean => state.ui.isLoading

/**
 * Selects the error message.
 * @param state - Store state
 * @returns Error message or null
 */
export const selectError = (state: ConfigStore): string | null => state.ui.error

/**
 * Selects the currently selected part.
 * @param state - Store state
 * @returns Selected part name or null
 */
export const selectSelectedPart = (state: ConfigStore): string | null => state.ui.selectedPart

/**
 * Selects the currently hovered part.
 * @param state - Store state
 * @returns Hovered part name or null
 */
export const selectHoveredPart = (state: ConfigStore): string | null => state.ui.hoveredPart

/**
 * Selects the currently open panel.
 * @param state - Store state
 * @returns Open panel identifier or null
 */
export const selectPanelOpen = (state: ConfigStore): PanelType | null => state.ui.panelOpen

/**
 * Selects the complete history state.
 * @param state - Store state
 * @returns History state
 */
export const selectHistory = (state: ConfigStore): HistoryState => state.history

// ============================================================================
// Computed Selectors
// ============================================================================

/**
 * Material properties for 3D rendering.
 */
export interface MaterialProperties {
  roughness: number
  metalness: number
}

/**
 * Selects material-related properties for rendering.
 * @param state - Store state
 * @returns Roughness and metalness values
 */
export const selectMaterialProperties = (state: ConfigStore): MaterialProperties => ({
  roughness: state.config.roughness,
  metalness: state.config.metalness,
})

/**
 * Checks if the current material is metallic.
 * @param state - Store state
 * @returns True if material is metal or metalness > 0.5
 */
export const selectIsMetal = (state: ConfigStore): boolean =>
  state.config.material === 'metal' || state.config.metalness > 0.5

/**
 * Checks if the surface is matte (high roughness).
 * @param state - Store state
 * @returns True if roughness > 0.7
 */
export const selectIsMatte = (state: ConfigStore): boolean => state.config.roughness > 0.7

/**
 * Checks if the surface is glossy (low roughness).
 * @param state - Store state
 * @returns True if roughness < 0.3
 */
export const selectIsGlossy = (state: ConfigStore): boolean => state.config.roughness < 0.3

/**
 * Checks if any options are enabled.
 * @param state - Store state
 * @returns True if at least one option is enabled
 */
export const selectHasOptions = (state: ConfigStore): boolean =>
  Object.values(state.config.options).some(Boolean)

/**
 * Counts the number of enabled options.
 * @param state - Store state
 * @returns Number of enabled options
 */
export const selectEnabledOptionsCount = (state: ConfigStore): number =>
  Object.values(state.config.options).filter(Boolean).length

/**
 * Checks if a specific option is enabled.
 * @param option - Option key to check
 * @returns Selector function
 */
export const selectIsOptionEnabled =
  (option: string) =>
  (state: ConfigStore): boolean =>
    state.config.options[option] ?? false

// ============================================================================
// Composite Selectors
// ============================================================================

/**
 * Render configuration for 3D viewer.
 */
export interface RenderConfig {
  color: string
  material: MaterialType
  roughness: number
  metalness: number
}

/**
 * Selects configuration needed for 3D rendering.
 * Excludes non-visual properties like variant and options.
 * @param state - Store state
 * @returns Render-relevant configuration
 */
export const selectRenderConfig = (state: ConfigStore): RenderConfig => ({
  color: state.config.color,
  material: state.config.material,
  roughness: state.config.roughness,
  metalness: state.config.metalness,
})

/**
 * UI panel state for layout components.
 */
export interface UIPanelState {
  panelOpen: PanelType | null
  isLoading: boolean
  error: string | null
}

/**
 * Selects UI state relevant to panel management.
 * @param state - Store state
 * @returns Panel-related UI state
 */
export const selectUIPanelState = (state: ConfigStore): UIPanelState => ({
  panelOpen: state.ui.panelOpen,
  isLoading: state.ui.isLoading,
  error: state.ui.error,
})

/**
 * History status for undo/redo controls.
 */
export interface HistoryStatus {
  canUndo: boolean
  canRedo: boolean
  historyLength: number
  futureLength: number
}

/**
 * Selects history status for UI controls.
 * @param state - Store state
 * @returns History availability status
 */
export const selectHistoryStatus = (state: ConfigStore): HistoryStatus => ({
  canUndo: state.history.past.length > 0,
  canRedo: state.history.future.length > 0,
  historyLength: state.history.past.length,
  futureLength: state.history.future.length,
})

/**
 * Interaction state for 3D canvas.
 */
export interface InteractionState {
  selectedPart: string | null
  hoveredPart: string | null
}

/**
 * Selects interaction state for 3D canvas events.
 * @param state - Store state
 * @returns Part selection/hover state
 */
export const selectInteractionState = (state: ConfigStore): InteractionState => ({
  selectedPart: state.ui.selectedPart,
  hoveredPart: state.ui.hoveredPart,
})

// ============================================================================
// Action Selectors
// ============================================================================

/**
 * Selects the setColor action.
 */
export const selectSetColor = (state: ConfigStore) => state.setColor

/**
 * Selects the setMaterial action.
 */
export const selectSetMaterial = (state: ConfigStore) => state.setMaterial

/**
 * Selects the setRoughness action.
 */
export const selectSetRoughness = (state: ConfigStore) => state.setRoughness

/**
 * Selects the setMetalness action.
 */
export const selectSetMetalness = (state: ConfigStore) => state.setMetalness

/**
 * Selects the applyConfig action.
 */
export const selectApplyConfig = (state: ConfigStore) => state.applyConfig

/**
 * Selects the undo action.
 */
export const selectUndo = (state: ConfigStore) => state.undo

/**
 * Selects the redo action.
 */
export const selectRedo = (state: ConfigStore) => state.redo

// ============================================================================
// Custom Hooks
// ============================================================================

/**
 * Hook to access the current color with optimized subscriptions.
 * @returns Current color string
 */
export function useConfigColor(): string {
  return useConfigStore(selectColor)
}

/**
 * Hook to access the current material type.
 * @returns Current material type
 */
export function useConfigMaterial(): MaterialType {
  return useConfigStore(selectMaterial)
}

/**
 * Hook to access material rendering properties.
 * Uses shallow comparison to prevent unnecessary re-renders.
 * @returns Material properties (roughness, metalness)
 */
export function useMaterialProperties(): MaterialProperties {
  return useConfigStore(useShallow(selectMaterialProperties))
}

/**
 * Hook to access the complete render configuration.
 * Uses shallow comparison for object stability.
 * @returns Render-relevant configuration
 */
export function useRenderConfig(): RenderConfig {
  return useConfigStore(useShallow(selectRenderConfig))
}

/**
 * Hook to access the loading state.
 * @returns True if loading
 */
export function useLoadingState(): boolean {
  return useConfigStore(selectIsLoading)
}

/**
 * Hook to access the error state.
 * @returns Error message or null
 */
export function useErrorState(): string | null {
  return useConfigStore(selectError)
}

/**
 * Hook to access history status for undo/redo controls.
 * Uses shallow comparison for object stability.
 * @returns History status
 */
export function useHistoryStatus(): HistoryStatus {
  return useConfigStore(useShallow(selectHistoryStatus))
}

/**
 * Hook to access UI panel state.
 * Uses shallow comparison for object stability.
 * @returns Panel state
 */
export function useUIPanelState(): UIPanelState {
  return useConfigStore(useShallow(selectUIPanelState))
}

/**
 * Hook to access interaction state (selection/hover).
 * Uses shallow comparison for object stability.
 * @returns Interaction state
 */
export function useInteractionState(): InteractionState {
  return useConfigStore(useShallow(selectInteractionState))
}

/**
 * Hook to check if a specific option is enabled.
 * @param option - Option key to check
 * @returns True if option is enabled
 */
export function useIsOptionEnabled(option: string): boolean {
  return useConfigStore(selectIsOptionEnabled(option))
}

/**
 * Hook to access the complete configuration.
 * Uses shallow comparison for object stability.
 * @returns Current product configuration
 */
export function useConfig(): ProductConfig {
  return useConfigStore(useShallow(selectConfig))
}

/**
 * Hook to access configuration actions.
 * Returns stable action references (no re-renders on state change).
 * @returns Configuration action functions
 */
export function useConfigActions() {
  return useConfigStore(
    useShallow((state) => ({
      setColor: state.setColor,
      setMaterial: state.setMaterial,
      setRoughness: state.setRoughness,
      setMetalness: state.setMetalness,
      setVariant: state.setVariant,
      toggleOption: state.toggleOption,
      applyConfig: state.applyConfig,
      resetConfig: state.resetConfig,
    }))
  )
}

/**
 * Hook to access UI actions.
 * Returns stable action references.
 * @returns UI action functions
 */
export function useUIActions() {
  return useConfigStore(
    useShallow((state) => ({
      selectPart: state.selectPart,
      hoverPart: state.hoverPart,
      togglePanel: state.togglePanel,
      setLoading: state.setLoading,
      setError: state.setError,
    }))
  )
}

/**
 * Hook to access history actions.
 * Returns stable action references.
 * @returns History action functions
 */
export function useHistoryActions() {
  return useConfigStore(
    useShallow((state) => ({
      undo: state.undo,
      redo: state.redo,
      clearHistory: state.clearHistory,
    }))
  )
}
