/**
 * Export & Import Utilities
 *
 * Functions for configuration export, import, local persistence,
 * file download, and clipboard operations.
 *
 * @module lib/utils/export
 *
 * @remarks
 * Module 5.5 - Sharing & Export System
 *
 * Features:
 * - Versioned JSON export format
 * - Zod-validated imports
 * - localStorage save/load with named slots
 * - File download utility
 * - Clipboard API integration with fallback
 *
 * Security Notes:
 * - All imports are validated via Zod before use
 * - Unknown keys are rejected
 * - Storage quota is handled gracefully
 * - No blind imports allowed
 *
 * @example
 * // Export current config
 * const json = exportConfigToJSON(config)
 *
 * // Import from JSON
 * const result = importConfigFromJSON(jsonString)
 * if (result.success) applyConfig(result.data)
 */

import { z } from 'zod'
import { ConfigSchema } from '@/lib/schemas/config'
import { DEFAULT_CONFIG } from '@/types/config'
import type { ProductConfig } from '@/types/config'

// ============================================================================
// Constants
// ============================================================================

/** Current export format version */
export const EXPORT_VERSION = '1.0'

/** localStorage key prefix for saved configs */
const STORAGE_PREFIX = 'lumina-config-'

/** localStorage key for save index */
const STORAGE_INDEX_KEY = 'lumina-config-index'

/** Maximum number of local saves */
const MAX_LOCAL_SAVES = 20

/** Maximum file size for import (1MB) */
const MAX_IMPORT_SIZE = 1_048_576

// ============================================================================
// Export Schema
// ============================================================================

/**
 * Export file format schema.
 */
const ExportSchema = z.object({
  version: z.string().min(1, 'Version is required'),
  exportedAt: z.string().datetime({ message: 'Invalid date format' }),
  config: ConfigSchema,
}).strict()

/**
 * Exported configuration type.
 */
export type ExportedConfig = z.infer<typeof ExportSchema>

/**
 * Save slot metadata.
 */
export interface SaveSlot {
  /** Unique save ID */
  id: string
  /** User-provided name */
  name: string
  /** Timestamp of save */
  savedAt: string
  /** Configuration snapshot */
  config: ProductConfig
}

/**
 * Import result type.
 */
export type ImportResult =
  | { success: true; data: ProductConfig; version: string }
  | { success: false; error: string }

// ============================================================================
// JSON Export
// ============================================================================

/**
 * Exports a configuration to a versioned JSON string.
 *
 * @param config - Configuration to export
 * @returns JSON string
 *
 * @example
 * const json = exportConfigToJSON(currentConfig)
 * downloadFile(json, 'config.json', 'application/json')
 */
export function exportConfigToJSON(config: ProductConfig): string {
  const exportData: ExportedConfig = {
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    config,
  }

  return JSON.stringify(exportData, null, 2)
}

/**
 * Exports a configuration as a Blob.
 *
 * @param config - Configuration to export
 * @returns Blob containing JSON data
 */
export function exportConfigToBlob(config: ProductConfig): Blob {
  const json = exportConfigToJSON(config)
  return new Blob([json], { type: 'application/json' })
}

// ============================================================================
// JSON Import
// ============================================================================

/**
 * Imports and validates a configuration from JSON string.
 *
 * @param jsonString - JSON string to import
 * @returns Import result with validated config or error message
 *
 * @example
 * const result = importConfigFromJSON(fileContents)
 * if (result.success) {
 *   applyConfig(result.data)
 * } else {
 *   showToast({ message: result.error, type: 'error' })
 * }
 */
export function importConfigFromJSON(jsonString: string): ImportResult {
  // Size check
  if (jsonString.length > MAX_IMPORT_SIZE) {
    return { success: false, error: 'File is too large (max 1MB)' }
  }

  // Parse JSON
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonString)
  } catch {
    return { success: false, error: 'Invalid JSON format' }
  }

  // Validate structure
  const result = ExportSchema.safeParse(parsed)
  if (!result.success) {
    const firstIssue = result.error.issues[0]
    return {
      success: false,
      error: firstIssue ? `Invalid configuration: ${firstIssue.message}` : 'Invalid configuration format',
    }
  }

  return {
    success: true,
    data: result.data.config as ProductConfig,
    version: result.data.version,
  }
}

/**
 * Imports configuration from a File object.
 *
 * @param file - File to import
 * @returns Promise resolving to import result
 */
export async function importConfigFromFile(file: File): Promise<ImportResult> {
  // Validate file type
  if (!file.name.endsWith('.json') && file.type !== 'application/json') {
    return { success: false, error: 'Only JSON files are supported' }
  }

  // Size check
  if (file.size > MAX_IMPORT_SIZE) {
    return { success: false, error: 'File is too large (max 1MB)' }
  }

  try {
    const text = await file.text()
    return importConfigFromJSON(text)
  } catch {
    return { success: false, error: 'Failed to read file' }
  }
}

// ============================================================================
// Local Persistence
// ============================================================================

/**
 * Gets the save index from localStorage.
 *
 * @returns Array of save slot metadata
 */
export function getSaveIndex(): SaveSlot[] {
  try {
    const raw = localStorage.getItem(STORAGE_INDEX_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed as SaveSlot[]
  } catch {
    return []
  }
}

/**
 * Saves a configuration to localStorage.
 *
 * @param name - User-provided name for the save
 * @param config - Configuration to save
 * @returns Save slot metadata or error
 */
export function saveConfigLocally(
  name: string,
  config: ProductConfig
): { success: true; slot: SaveSlot } | { success: false; error: string } {
  const trimmedName = name.trim()
  if (!trimmedName) {
    return { success: false, error: 'Save name cannot be empty' }
  }

  if (trimmedName.length > 100) {
    return { success: false, error: 'Save name too long (max 100 characters)' }
  }

  try {
    const index = getSaveIndex()

    // Check limit
    if (index.length >= MAX_LOCAL_SAVES) {
      return { success: false, error: `Maximum ${MAX_LOCAL_SAVES} saves reached. Delete some first.` }
    }

    // Create slot
    const slot: SaveSlot = {
      id: `save-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmedName,
      savedAt: new Date().toISOString(),
      config,
    }

    // Save config data
    localStorage.setItem(`${STORAGE_PREFIX}${slot.id}`, JSON.stringify(config))

    // Update index
    index.push(slot)
    localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(index))

    return { success: true, slot }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return { success: false, error: 'Storage is full. Delete some saves first.' }
    }
    return { success: false, error: 'Failed to save configuration' }
  }
}

/**
 * Loads a saved configuration from localStorage.
 *
 * @param slotId - Save slot ID to load
 * @returns Loaded configuration or error
 */
export function loadConfigLocally(
  slotId: string
): { success: true; config: ProductConfig } | { success: false; error: string } {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${slotId}`)
    if (!raw) {
      return { success: false, error: 'Save not found' }
    }

    const parsed = JSON.parse(raw)
    const result = ConfigSchema.safeParse(parsed)

    if (!result.success) {
      return { success: false, error: 'Saved configuration is invalid or corrupted' }
    }

    return { success: true, config: result.data as ProductConfig }
  } catch {
    return { success: false, error: 'Failed to load configuration' }
  }
}

/**
 * Deletes a saved configuration from localStorage.
 *
 * @param slotId - Save slot ID to delete
 * @returns Whether deletion was successful
 */
export function deleteSaveLocally(slotId: string): boolean {
  try {
    // Remove config data
    localStorage.removeItem(`${STORAGE_PREFIX}${slotId}`)

    // Update index
    const index = getSaveIndex()
    const filtered = index.filter((s) => s.id !== slotId)
    localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(filtered))

    return true
  } catch {
    return false
  }
}

/**
 * Overwrites an existing save slot.
 *
 * @param slotId - Save slot ID to overwrite
 * @param config - New configuration
 * @returns Whether overwrite was successful
 */
export function overwriteSaveLocally(slotId: string, config: ProductConfig): boolean {
  try {
    const index = getSaveIndex()
    const slotIndex = index.findIndex((s) => s.id === slotId)
    if (slotIndex === -1) return false

    // Update config data
    localStorage.setItem(`${STORAGE_PREFIX}${slotId}`, JSON.stringify(config))

    // Update timestamp in index
    const updatedIndex = [...index]
    const slot = updatedIndex[slotIndex]
    if (slot) {
      updatedIndex[slotIndex] = { ...slot, savedAt: new Date().toISOString() }
    }
    localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(updatedIndex))

    return true
  } catch {
    return false
  }
}

// ============================================================================
// File Download
// ============================================================================

/**
 * Downloads a string as a file.
 *
 * @param content - File content
 * @param filename - Download filename
 * @param mimeType - MIME type of the file
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType })
  downloadBlob(blob, filename)
}

/**
 * Downloads a Blob as a file.
 *
 * @param blob - Blob to download
 * @param filename - Download filename
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.style.display = 'none'

  document.body.appendChild(link)
  link.click()

  // Cleanup
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// ============================================================================
// Clipboard
// ============================================================================

/**
 * Copies text to clipboard using the Clipboard API with fallback.
 *
 * @param text - Text to copy
 * @returns Whether copy was successful
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  // Try modern Clipboard API first
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback: execCommand
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    textarea.style.top = '-9999px'
    textarea.setAttribute('readonly', '')

    document.body.appendChild(textarea)
    textarea.select()

    const success = document.execCommand('copy')
    document.body.removeChild(textarea)

    return success
  } catch {
    return false
  }
}

/**
 * Copies configuration JSON to clipboard.
 *
 * @param config - Configuration to copy
 * @returns Whether copy was successful
 */
export async function copyConfigToClipboard(config: ProductConfig): Promise<boolean> {
  const json = exportConfigToJSON(config)
  return copyToClipboard(json)
}

// ============================================================================
// Config Comparison
// ============================================================================

/**
 * Compares two configurations for differences.
 *
 * @param a - First configuration
 * @param b - Second configuration
 * @returns Array of changed field names
 */
export function getConfigDifferences(a: ProductConfig, b: ProductConfig): string[] {
  const changes: string[] = []

  if (a.color !== b.color) changes.push('color')
  if (a.material !== b.material) changes.push('material')
  if (a.roughness !== b.roughness) changes.push('roughness')
  if (a.metalness !== b.metalness) changes.push('metalness')
  if (a.variant !== b.variant) changes.push('variant')

  const aKeys = Object.keys(a.options)
  const bKeys = Object.keys(b.options)
  const allKeys = new Set([...aKeys, ...bKeys])
  for (const key of allKeys) {
    if (a.options[key] !== b.options[key]) {
      changes.push(`options.${key}`)
    }
  }

  return changes
}

/**
 * Formats a configuration for display preview.
 *
 * @param config - Configuration to format
 * @returns Human-readable summary
 */
export function formatConfigPreview(config: ProductConfig): string {
  const parts: string[] = [
    `Color: ${config.color}`,
    `Material: ${config.material}`,
    `Roughness: ${Math.round(config.roughness * 100)}%`,
    `Metalness: ${Math.round(config.metalness * 100)}%`,
  ]

  if (config.variant !== DEFAULT_CONFIG.variant) {
    parts.push(`Variant: ${config.variant}`)
  }

  const optionEntries = Object.entries(config.options)
  if (optionEntries.length > 0) {
    const optionsList = optionEntries
      .map(([key, value]) => `${key}: ${value ? 'on' : 'off'}`)
      .join(', ')
    parts.push(`Options: ${optionsList}`)
  }

  return parts.join('\n')
}
