'use client'

/**
 * URL State Synchronization Hook
 *
 * Provides bidirectional sync between Zustand store and URL parameters.
 * Enables configuration persistence, deep-linking, and shareable URLs.
 *
 * @module lib/hooks/use-url-state
 *
 * @example
 * // In a client component within NuqsAdapter
 * function ConfiguratorPage() {
 *   useUrlStateSync()
 *   return <Configurator />
 * }
 *
 * URL Parameter Mapping:
 * | Param     | Type          | Example            |
 * |-----------|---------------|---------------------|
 * | color     | hex (no #)    | color=3B82F6       |
 * | material  | MaterialType  | material=metal     |
 * | roughness | 0-1           | roughness=0.50     |
 * | metalness | 0-1           | metalness=1.00     |
 * | variant   | string        | variant=large      |
 * | options   | key:on/off    | options=led:on,wifi:off |
 */

import { useEffect, useRef, useCallback } from 'react'
import { useQueryStates, parseAsString, parseAsFloat } from 'nuqs'
import { useConfigStore } from '@/lib/store/config-store'
import { selectConfig, selectApplyConfig } from '@/lib/store/selectors'
import {
  encodeColor,
  decodeColor,
  decodeMaterial,
  encodeOptions,
  decodeOptions,
  URL_PARAM_KEYS,
} from '@/lib/utils/url'
import { DEFAULT_CONFIG } from '@/types/config'
import type { ProductConfig, PartialProductConfig } from '@/types/config'

// ============================================================================
// Configuration
// ============================================================================

/**
 * Debounce delay for URL updates (ms).
 * Prevents excessive history entries during rapid changes.
 */
const URL_UPDATE_DEBOUNCE = 300

// ============================================================================
// URL State Hook
// ============================================================================

/**
 * Hook to synchronize configuration state with URL parameters.
 *
 * Features:
 * - Initializes store from URL on mount
 * - Updates URL when store changes (debounced)
 * - Validates all incoming URL values
 * - Falls back to defaults for invalid values
 * - Uses replaceState to avoid polluting history
 *
 * @remarks
 * This hook should be used once at the root of the configurator.
 * It automatically handles bidirectional sync.
 *
 * Edge cases:
 * - Invalid URL params are ignored (fallback to defaults)
 * - Empty params result in default config
 * - Rapid changes are batched via debounce
 */
export function useUrlStateSync(): void {
  // Track if initial sync has occurred
  const initializedRef = useRef(false)
  const isUpdatingFromUrl = useRef(false)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Get store state and actions
  const config = useConfigStore(selectConfig)
  const applyConfig = useConfigStore(selectApplyConfig)

  // Setup nuqs query state with parsers
  const [urlState, setUrlState] = useQueryStates(
    {
      [URL_PARAM_KEYS.color]: parseAsString,
      [URL_PARAM_KEYS.material]: parseAsString,
      [URL_PARAM_KEYS.roughness]: parseAsFloat,
      [URL_PARAM_KEYS.metalness]: parseAsFloat,
      [URL_PARAM_KEYS.variant]: parseAsString,
      [URL_PARAM_KEYS.options]: parseAsString,
    },
    {
      history: 'replace', // Use replaceState to avoid history pollution
      shallow: true, // Don't trigger server-side navigation
    }
  )

  /**
   * Parses URL state to partial config with validation.
   */
  const parseUrlToConfig = useCallback((): PartialProductConfig => {
    const result: PartialProductConfig = {}

    // Color
    if (urlState.color) {
      const decoded = decodeColor(urlState.color)
      if (decoded) result.color = decoded
    }

    // Material
    if (urlState.material) {
      const decoded = decodeMaterial(urlState.material)
      if (decoded) result.material = decoded
    }

    // Roughness (validate range)
    if (urlState.roughness !== null && urlState.roughness !== undefined) {
      if (urlState.roughness >= 0 && urlState.roughness <= 1) {
        result.roughness = Math.round(urlState.roughness * 100) / 100
      }
    }

    // Metalness (validate range)
    if (urlState.metalness !== null && urlState.metalness !== undefined) {
      if (urlState.metalness >= 0 && urlState.metalness <= 1) {
        result.metalness = Math.round(urlState.metalness * 100) / 100
      }
    }

    // Variant
    if (urlState.variant) {
      result.variant = urlState.variant
    }

    // Options
    if (urlState.options) {
      const decoded = decodeOptions(urlState.options)
      if (Object.keys(decoded).length > 0) {
        result.options = decoded
      }
    }

    return result
  }, [urlState])

  /**
   * Updates URL from config (debounced).
   */
  const syncConfigToUrl = useCallback(
    (configToSync: ProductConfig) => {
      // Don't sync back if we're updating from URL
      if (isUpdatingFromUrl.current) return

      // Clear existing timer
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }

      // Debounce URL updates
      debounceTimer.current = setTimeout(() => {
        // Only set non-default values
        const updates: Record<string, string | number | null> = {
          [URL_PARAM_KEYS.color]:
            configToSync.color !== DEFAULT_CONFIG.color
              ? encodeColor(configToSync.color)
              : null,
          [URL_PARAM_KEYS.material]:
            configToSync.material !== DEFAULT_CONFIG.material
              ? configToSync.material
              : null,
          [URL_PARAM_KEYS.roughness]:
            configToSync.roughness !== DEFAULT_CONFIG.roughness
              ? Math.round(configToSync.roughness * 100) / 100
              : null,
          [URL_PARAM_KEYS.metalness]:
            configToSync.metalness !== DEFAULT_CONFIG.metalness
              ? Math.round(configToSync.metalness * 100) / 100
              : null,
          [URL_PARAM_KEYS.variant]:
            configToSync.variant !== DEFAULT_CONFIG.variant
              ? configToSync.variant
              : null,
          [URL_PARAM_KEYS.options]:
            Object.keys(configToSync.options).length > 0
              ? encodeOptions(configToSync.options)
              : null,
        }

        setUrlState(updates).catch((error) => {
          if (process.env.NODE_ENV === 'development') {
            console.error('[URL Sync] Failed to update URL:', error)
          }
        })
      }, URL_UPDATE_DEBOUNCE)
    },
    [setUrlState]
  )

  // Initialize store from URL on mount
  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true

    const urlConfig = parseUrlToConfig()

    // Only apply if URL has config params
    if (Object.keys(urlConfig).length > 0) {
      isUpdatingFromUrl.current = true
      applyConfig(urlConfig)

      // Reset flag after store update completes
      requestAnimationFrame(() => {
        isUpdatingFromUrl.current = false
      })
    }
  }, [parseUrlToConfig, applyConfig])

  // Sync store changes to URL
  useEffect(() => {
    // Skip initial render
    if (!initializedRef.current) return

    syncConfigToUrl(config)
  }, [config, syncConfigToUrl])

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current)
      }
    }
  }, [])
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook to get the current shareable URL.
 *
 * @returns Current configuration as a shareable URL
 */
export function useShareableUrl(): string {
  const config = useConfigStore(selectConfig)

  if (typeof window === 'undefined') {
    return ''
  }

  const params = new URLSearchParams()

  if (config.color !== DEFAULT_CONFIG.color) {
    params.set(URL_PARAM_KEYS.color, encodeColor(config.color))
  }
  if (config.material !== DEFAULT_CONFIG.material) {
    params.set(URL_PARAM_KEYS.material, config.material)
  }
  if (config.roughness !== DEFAULT_CONFIG.roughness) {
    params.set(URL_PARAM_KEYS.roughness, config.roughness.toFixed(2))
  }
  if (config.metalness !== DEFAULT_CONFIG.metalness) {
    params.set(URL_PARAM_KEYS.metalness, config.metalness.toFixed(2))
  }
  if (config.variant !== DEFAULT_CONFIG.variant) {
    params.set(URL_PARAM_KEYS.variant, config.variant)
  }
  const encodedOptions = encodeOptions(config.options)
  if (encodedOptions) {
    params.set(URL_PARAM_KEYS.options, encodedOptions)
  }

  const queryString = params.toString()
  return queryString
    ? `${window.location.origin}${window.location.pathname}?${queryString}`
    : `${window.location.origin}${window.location.pathname}`
}

/**
 * Hook to clear all URL parameters.
 *
 * @returns Function to clear URL params
 */
export function useClearUrlParams() {
  const [, setUrlState] = useQueryStates(
    {
      [URL_PARAM_KEYS.color]: parseAsString,
      [URL_PARAM_KEYS.material]: parseAsString,
      [URL_PARAM_KEYS.roughness]: parseAsFloat,
      [URL_PARAM_KEYS.metalness]: parseAsFloat,
      [URL_PARAM_KEYS.variant]: parseAsString,
      [URL_PARAM_KEYS.options]: parseAsString,
    },
    { history: 'replace' }
  )

  return useCallback(() => {
    setUrlState({
      [URL_PARAM_KEYS.color]: null,
      [URL_PARAM_KEYS.material]: null,
      [URL_PARAM_KEYS.roughness]: null,
      [URL_PARAM_KEYS.metalness]: null,
      [URL_PARAM_KEYS.variant]: null,
      [URL_PARAM_KEYS.options]: null,
    }).catch((error) => {
      if (process.env.NODE_ENV === 'development') {
        console.error('[URL Sync] Failed to clear URL params:', error)
      }
    })
  }, [setUrlState])
}
