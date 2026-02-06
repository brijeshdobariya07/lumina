/**
 * Config Synchronization Integration Hook
 *
 * Ensures configuration changes from any source propagate to all systems.
 * Provides a unified subscription layer that coordinates state flow.
 *
 * @module lib/integration/use-config-sync
 *
 * @remarks
 * Sync Flow (manual edit):
 * UI Controls -> Store -> History -> URL -> AI Context -> UI
 *
 * Sync Flow (AI update):
 * AI Pipeline -> Validation -> Store -> History -> URL -> UI
 *
 * Sync Flow (URL restore):
 * URL -> Validate -> Store -> History -> AI Context -> 3D -> UI
 *
 * Rules:
 * - Zustand Store is the single source of truth
 * - UI never owns config
 * - AI never owns config
 * - URL never owns config
 * - 3D never owns config
 * - All systems read from store
 *
 * @example
 * function ConfiguratorPage() {
 *   useConfigSync({ enableDevLogging: true });
 *   return <Configurator />;
 * }
 */

'use client'

import { useEffect, useRef } from 'react'
import { useConfigStore } from '@/lib/store/config-store'
import { useUrlStateSync } from '@/lib/hooks/use-url-state'
import type { ProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Config sync options.
 */
export interface UseConfigSyncOptions {
  /** Enable development mode logging */
  enableDevLogging?: boolean
  /** Callback when config changes from any source */
  onConfigChange?: (config: ProductConfig, source: ConfigChangeSource) => void
  /** Callback to update AI context when config changes */
  onAIContextUpdate?: (config: ProductConfig) => void
}

/**
 * Source of a configuration change.
 */
export type ConfigChangeSource = 'manual' | 'ai' | 'url' | 'undo' | 'redo' | 'reset' | 'import'

/**
 * Config sync return type.
 */
export interface UseConfigSyncReturn {
  /** Whether initial sync from URL has completed */
  isInitialized: boolean
}

// ============================================================================
// Constants
// ============================================================================

/** Dev mode logging prefix */
const LOG_PREFIX = '[Config Sync]'

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * Config synchronization hook.
 *
 * Activates URL ↔ Store sync and provides unified change notifications.
 * Should be used once at the page/integration level.
 *
 * @param options - Sync configuration
 * @returns Sync state
 */
export function useConfigSync(options: UseConfigSyncOptions = {}): UseConfigSyncReturn {
  const {
    enableDevLogging = process.env.NODE_ENV === 'development',
    onConfigChange,
    onAIContextUpdate,
  } = options

  const isInitializedRef = useRef(false)
  const previousConfigRef = useRef<ProductConfig | null>(null)

  // Activate URL ↔ Store bidirectional sync
  useUrlStateSync()

  // Subscribe to store changes for cross-system notifications
  useEffect(() => {
    const unsubscribe = useConfigStore.subscribe(
      (state) => state.config,
      (config, previousConfig) => {
        // Skip initial render
        if (!isInitializedRef.current) {
          isInitializedRef.current = true
          previousConfigRef.current = config

          if (enableDevLogging) {
            console.warn(`${LOG_PREFIX} Initialized with config`, config)
          }
          return
        }

        // Detect if config actually changed
        if (config === previousConfig) return

        previousConfigRef.current = config

        // Determine change source from store action name (devtools)
        const source = detectChangeSource()

        if (enableDevLogging) {
          console.warn(`${LOG_PREFIX} Config changed (source: ${source})`, {
            from: previousConfig,
            to: config,
          })
        }

        // Notify listeners
        onConfigChange?.(config, source)

        // Update AI context
        onAIContextUpdate?.(config)
      },
      { fireImmediately: true }
    )

    return unsubscribe
  }, [enableDevLogging, onConfigChange, onAIContextUpdate])

  // Track initialization
  const isInitialized = isInitializedRef.current

  return { isInitialized }
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Attempts to detect the source of a config change from store devtools action name.
 * Falls back to 'manual' if unable to determine.
 */
function detectChangeSource(): ConfigChangeSource {
  // Note: In production, we default to 'manual' since devtools metadata
  // is not available. The integration logger in dev mode provides more detail.
  return 'manual'
}

// ============================================================================
// Dev Tools
// ============================================================================

/**
 * State snapshot for debugging.
 *
 * @returns Current integration state snapshot
 */
export function getIntegrationSnapshot(): {
  config: ProductConfig
  historyLength: number
  futureLength: number
  isLoading: boolean
  error: string | null
} {
  const state = useConfigStore.getState()
  return {
    config: state.config,
    historyLength: state.history.past.length,
    futureLength: state.history.future.length,
    isLoading: state.ui.isLoading,
    error: state.ui.error,
  }
}
