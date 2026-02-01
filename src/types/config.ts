/**
 * Configuration Types for Project Lumina
 *
 * Core TypeScript types and interfaces for product configuration,
 * UI state, history management, and store contracts.
 *
 * @module types/config
 */

// ============================================================================
// Material Types
// ============================================================================

/**
 * Supported material types for product surfaces.
 *
 * Each material affects rendering properties:
 * - plastic: Non-metallic, moderate roughness
 * - metal: Fully metallic, low roughness
 * - wood: Non-metallic, high roughness
 * - fabric: Non-metallic, very high roughness
 * - glass: Non-metallic, very low roughness, transparent
 * - ceramic: Non-metallic, low roughness
 */
export type MaterialType = 'plastic' | 'metal' | 'wood' | 'fabric' | 'glass' | 'ceramic'

/**
 * Array of all supported material types.
 * Useful for iteration and validation.
 */
export const MATERIAL_TYPES: readonly MaterialType[] = [
  'plastic',
  'metal',
  'wood',
  'fabric',
  'glass',
  'ceramic',
] as const

// ============================================================================
// Product Configuration
// ============================================================================

/**
 * Complete product configuration state.
 *
 * Represents all customizable properties of a product.
 * Used by the state store, 3D renderer, and AI pipeline.
 *
 * @example
 * const config: ProductConfig = {
 *   color: '#3B82F6',
 *   material: 'metal',
 *   roughness: 0.2,
 *   metalness: 1,
 *   variant: 'default',
 *   options: { engraving: true }
 * }
 */
export interface ProductConfig {
  /**
   * Product color as a hex string.
   * Must be in format #RRGGBB (e.g., '#3B82F6').
   */
  color: string

  /**
   * Surface material type.
   * Determines base rendering properties.
   */
  material: MaterialType

  /**
   * Surface roughness from 0 (smooth/glossy) to 1 (rough/matte).
   * Affects light scattering on the surface.
   */
  roughness: number

  /**
   * Metallic appearance from 0 (non-metallic) to 1 (fully metallic).
   * Affects reflectivity and color response.
   */
  metalness: number

  /**
   * Product variant identifier.
   * References different product models or sizes.
   */
  variant: string

  /**
   * Feature toggles as key-value pairs.
   * Enables/disables optional product features.
   */
  options: Record<string, boolean>
}

/**
 * Partial product configuration for incremental updates.
 *
 * Used by AI-generated configurations and partial state updates.
 * All fields are optional to support selective modifications.
 */
export type PartialProductConfig = Partial<ProductConfig>

/**
 * Default product configuration values.
 * Used for initial state and reset operations.
 */
export const DEFAULT_CONFIG: ProductConfig = {
  color: '#3B82F6',
  material: 'plastic',
  roughness: 0.5,
  metalness: 0,
  variant: 'default',
  options: {},
}

// ============================================================================
// UI State
// ============================================================================

/**
 * Panel identifiers for UI state management.
 */
export type PanelType = 'config' | 'chat'

/**
 * UI state for the configurator interface.
 *
 * Tracks user interactions, loading states, and errors.
 * Separated from product config for clean state management.
 */
export interface UIState {
  /**
   * Currently selected product part name.
   * Null when no part is selected.
   */
  selectedPart: string | null

  /**
   * Currently hovered product part name.
   * Null when no part is being hovered.
   */
  hoveredPart: string | null

  /**
   * Currently open panel.
   * Null when all panels are closed.
   */
  panelOpen: PanelType | null

  /**
   * Global loading state.
   * True during async operations (AI generation, etc.).
   */
  isLoading: boolean

  /**
   * Error message for display.
   * Null when no error is present.
   */
  error: string | null
}

/**
 * Default UI state values.
 */
export const DEFAULT_UI_STATE: UIState = {
  selectedPart: null,
  hoveredPart: null,
  panelOpen: null,
  isLoading: false,
  error: null,
}

// ============================================================================
// History State (Undo/Redo)
// ============================================================================

/**
 * History state for undo/redo functionality.
 *
 * Implements a standard undo/redo pattern with past, present, and future states.
 * Only tracks ProductConfig changes, not UI state.
 */
export interface HistoryState {
  /**
   * Stack of previous configurations (for undo).
   * Most recent is at the end of the array.
   */
  past: ProductConfig[]

  /**
   * Current configuration state.
   */
  present: ProductConfig

  /**
   * Stack of undone configurations (for redo).
   * Most recent undo is at the end of the array.
   */
  future: ProductConfig[]
}

/**
 * Maximum number of history entries to retain.
 * Prevents unbounded memory growth.
 */
export const MAX_HISTORY_LENGTH = 50

// ============================================================================
// Store Contract
// ============================================================================

/**
 * Configuration store action signatures.
 *
 * Defines the contract for state mutations.
 * Implementation provided by Zustand store in Module 2.2.
 */
export interface ConfigStoreActions {
  // Configuration actions
  /**
   * Set the product color.
   * @param color - Hex color string (#RRGGBB)
   */
  setColor: (color: string) => void

  /**
   * Set the material type.
   * @param material - Material type identifier
   */
  setMaterial: (material: MaterialType) => void

  /**
   * Set surface roughness.
   * @param roughness - Value from 0 to 1
   */
  setRoughness: (roughness: number) => void

  /**
   * Set metalness value.
   * @param metalness - Value from 0 to 1
   */
  setMetalness: (metalness: number) => void

  /**
   * Set product variant.
   * @param variant - Variant identifier
   */
  setVariant: (variant: string) => void

  /**
   * Toggle a product option.
   * @param option - Option key to toggle
   */
  toggleOption: (option: string) => void

  /**
   * Apply partial configuration update.
   * Used for AI-generated configs and batch updates.
   * @param partial - Partial configuration to merge
   */
  applyConfig: (partial: PartialProductConfig) => void

  /**
   * Reset configuration to defaults.
   */
  resetConfig: () => void

  // UI actions
  /**
   * Set selected product part.
   * @param part - Part name or null to deselect
   */
  selectPart: (part: string | null) => void

  /**
   * Set hovered product part.
   * @param part - Part name or null
   */
  hoverPart: (part: string | null) => void

  /**
   * Toggle a panel's open state.
   * @param panel - Panel identifier
   */
  togglePanel: (panel: PanelType) => void

  /**
   * Set loading state.
   * @param loading - Loading flag
   */
  setLoading: (loading: boolean) => void

  /**
   * Set error message.
   * @param error - Error message or null to clear
   */
  setError: (error: string | null) => void

  // History actions
  /**
   * Undo the last configuration change.
   */
  undo: () => void

  /**
   * Redo the last undone change.
   */
  redo: () => void

  /**
   * Check if undo is available.
   */
  canUndo: () => boolean

  /**
   * Check if redo is available.
   */
  canRedo: () => boolean

  /**
   * Clear all history (past and future).
   */
  clearHistory: () => void
}

/**
 * Complete configuration store interface.
 *
 * Combines state and actions for the Zustand store.
 * This is the contract that the store implementation must fulfill.
 */
export interface ConfigStore extends ConfigStoreActions {
  /**
   * Current product configuration.
   */
  config: ProductConfig

  /**
   * Current UI state.
   */
  ui: UIState

  /**
   * Configuration history for undo/redo.
   */
  history: HistoryState
}

// ============================================================================
// API Types
// ============================================================================

/**
 * AI configuration generation request.
 */
export interface AIConfigRequest {
  /**
   * User's natural language message.
   */
  message: string

  /**
   * Current configuration for context.
   */
  currentConfig: ProductConfig
}

/**
 * AI configuration generation response.
 */
export interface AIConfigResponse {
  /**
   * Whether generation was successful.
   */
  success: boolean

  /**
   * Generated partial configuration (on success).
   */
  config?: PartialProductConfig

  /**
   * Error message (on failure).
   */
  error?: string
}
