/**
 * Configuration Panel Hooks
 *
 * Custom hooks for configuration panel state and interactions.
 * Provides debounced updates and controlled input handling.
 *
 * @module components/features/configurator/hooks
 *
 * @remarks
 * These hooks optimize configuration panel performance by:
 * - Debouncing rapid changes (e.g., slider dragging)
 * - Providing stable callbacks
 * - Memoizing selectors
 *
 * @example
 * const { value, onChange, onCommit } = useDebouncedSlider({
 *   getValue: (state) => state.config.roughness,
 *   setValue: (state) => state.setRoughness,
 * });
 */

'use client'

import { useCallback, useState, useRef, useEffect, useMemo } from 'react'
import { useConfigStore } from '@/lib/store/config-store'
import type { ConfigStore, MaterialType } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Debounced value hook options.
 */
export interface UseDebouncedValueOptions<T> {
  /** Selector to get value from store */
  getValue: (state: ConfigStore) => T
  /** Selector to get setter from store */
  setValue: (state: ConfigStore) => (value: T) => void
  /** Debounce delay in milliseconds */
  delay?: number
}

/**
 * Debounced value hook return type.
 */
export interface UseDebouncedValueReturn<T> {
  /** Current local value (may differ from store during dragging) */
  value: T
  /** Change handler for immediate local updates */
  onChange: (value: T) => void
  /** Commit handler to sync with store */
  onCommit: () => void
  /** Whether value differs from store */
  isDirty: boolean
}

/**
 * Collapsible section state.
 */
export interface SectionState {
  [key: string]: boolean
}

// ============================================================================
// Constants
// ============================================================================

/** Default debounce delay for sliders */
const DEFAULT_DEBOUNCE_DELAY = 150

/** Preset configurations */
export const PRESETS = {
  default: {
    label: 'Default',
    config: {
      color: '#3B82F6',
      material: 'plastic' as MaterialType,
      roughness: 0.5,
      metalness: 0,
    },
  },
  chrome: {
    label: 'Chrome',
    config: {
      color: '#E5E7EB',
      material: 'metal' as MaterialType,
      roughness: 0.1,
      metalness: 1,
    },
  },
  matte: {
    label: 'Matte Black',
    config: {
      color: '#1F2937',
      material: 'plastic' as MaterialType,
      roughness: 0.9,
      metalness: 0,
    },
  },
  wood: {
    label: 'Natural Wood',
    config: {
      color: '#92400E',
      material: 'wood' as MaterialType,
      roughness: 0.8,
      metalness: 0,
    },
  },
} as const

export type PresetKey = keyof typeof PRESETS

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook for debounced numeric value updates.
 *
 * Maintains local state during rapid changes (e.g., slider drag)
 * and commits to store on release or after debounce delay.
 *
 * @param options - Hook configuration
 * @returns Controlled value and handlers
 *
 * @example
 * function RoughnessSlider() {
 *   const { value, onChange, onCommit } = useDebouncedValue({
 *     getValue: (s) => s.config.roughness,
 *     setValue: (s) => s.setRoughness,
 *   });
 *
 *   return (
 *     <input
 *       type="range"
 *       value={value}
 *       onChange={(e) => onChange(Number(e.target.value))}
 *       onMouseUp={onCommit}
 *     />
 *   );
 * }
 */
export function useDebouncedValue<T>(
  options: UseDebouncedValueOptions<T>
): UseDebouncedValueReturn<T> {
  const { getValue, setValue, delay = DEFAULT_DEBOUNCE_DELAY } = options

  // Store values
  const storeValue = useConfigStore(getValue)
  const storeSetter = useConfigStore(setValue)

  // Local state for immediate updates
  const [localValue, setLocalValue] = useState<T>(storeValue)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Sync local value when store changes externally
  useEffect(() => {
    setLocalValue(storeValue)
  }, [storeValue])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  // Handle local changes with debounced store update
  const onChange = useCallback(
    (value: T) => {
      setLocalValue(value)

      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }

      // Schedule store update
      timeoutRef.current = setTimeout(() => {
        storeSetter(value)
      }, delay)
    },
    [storeSetter, delay]
  )

  // Immediately commit to store
  const onCommit = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    storeSetter(localValue)
  }, [storeSetter, localValue])

  const isDirty = localValue !== storeValue

  return {
    value: localValue,
    onChange,
    onCommit,
    isDirty,
  }
}

/**
 * Hook for managing collapsible section states.
 *
 * @param initialState - Initial open/closed states
 * @returns Section state and toggle handler
 *
 * @example
 * const { sections, toggleSection } = useSections({
 *   appearance: true,
 *   surface: true,
 *   options: false,
 * });
 */
export function useSections(
  initialState: SectionState
): {
  sections: SectionState
  toggleSection: (key: string) => void
  openSection: (key: string) => void
  closeSection: (key: string) => void
} {
  const [sections, setSections] = useState<SectionState>(initialState)

  const toggleSection = useCallback((key: string) => {
    setSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }, [])

  const openSection = useCallback((key: string) => {
    setSections((prev) => ({
      ...prev,
      [key]: true,
    }))
  }, [])

  const closeSection = useCallback((key: string) => {
    setSections((prev) => ({
      ...prev,
      [key]: false,
    }))
  }, [])

  return { sections, toggleSection, openSection, closeSection }
}

/**
 * Hook for configuration panel state.
 *
 * Provides all store values and actions needed by the config panel.
 *
 * @returns Configuration state and actions
 */
export function useConfigPanel(): {
  // Current values
  color: string
  material: MaterialType
  roughness: number
  metalness: number
  variant: string
  options: Record<string, boolean>
  // Actions
  setColor: (color: string) => void
  setMaterial: (material: MaterialType) => void
  setRoughness: (roughness: number) => void
  setMetalness: (metalness: number) => void
  setVariant: (variant: string) => void
  toggleOption: (option: string) => void
  resetConfig: () => void
  applyPreset: (preset: PresetKey) => void
  // History
  canUndo: boolean
  canRedo: boolean
  undo: () => void
  redo: () => void
} {
  // Store selectors
  const color = useConfigStore((s) => s.config.color)
  const material = useConfigStore((s) => s.config.material)
  const roughness = useConfigStore((s) => s.config.roughness)
  const metalness = useConfigStore((s) => s.config.metalness)
  const variant = useConfigStore((s) => s.config.variant)
  const options = useConfigStore((s) => s.config.options)

  // Store actions
  const setColor = useConfigStore((s) => s.setColor)
  const setMaterial = useConfigStore((s) => s.setMaterial)
  const setRoughness = useConfigStore((s) => s.setRoughness)
  const setMetalness = useConfigStore((s) => s.setMetalness)
  const setVariant = useConfigStore((s) => s.setVariant)
  const toggleOption = useConfigStore((s) => s.toggleOption)
  const resetConfig = useConfigStore((s) => s.resetConfig)
  const applyConfig = useConfigStore((s) => s.applyConfig)

  // History
  const undo = useConfigStore((s) => s.undo)
  const redo = useConfigStore((s) => s.redo)
  const canUndoFn = useConfigStore((s) => s.canUndo)
  const canRedoFn = useConfigStore((s) => s.canRedo)

  // Memoize canUndo/canRedo to avoid function calls on every render
  const canUndo = useMemo(() => canUndoFn(), [canUndoFn])
  const canRedo = useMemo(() => canRedoFn(), [canRedoFn])

  // Apply preset
  const applyPreset = useCallback(
    (preset: PresetKey) => {
      const presetConfig = PRESETS[preset].config
      applyConfig(presetConfig)
    },
    [applyConfig]
  )

  return {
    color,
    material,
    roughness,
    metalness,
    variant,
    options,
    setColor,
    setMaterial,
    setRoughness,
    setMetalness,
    setVariant,
    toggleOption,
    resetConfig,
    applyPreset,
    canUndo,
    canRedo,
    undo,
    redo,
  }
}
