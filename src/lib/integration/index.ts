/**
 * System Integration Hooks
 *
 * Centralized exports for all integration hooks that wire
 * subsystems together into a unified application.
 *
 * @module lib/integration
 *
 * @remarks
 * These hooks should be used at the page/layout level to establish
 * data flow between AI, UI, State, 3D, History, and URL systems.
 *
 * @example
 * import { useAIBridge, useConfigSync, useHistorySync } from '@/lib/integration'
 */

export {
  useAIBridge,
  type AIContext,
  type UseAIBridgeOptions,
  type UseAIBridgeReturn,
} from './use-ai-bridge'

export {
  useConfigSync,
  getIntegrationSnapshot,
  type UseConfigSyncOptions,
  type UseConfigSyncReturn,
  type ConfigChangeSource,
} from './use-config-sync'

export {
  useHistorySync,
  type UseHistorySyncOptions,
  type UseHistorySyncReturn,
  type HistorySnapshot,
  type HistoryChangeType,
} from './use-history-sync'
