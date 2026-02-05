/**
 * Share Panel Component
 *
 * Main panel for all sharing, export, and save features.
 * Provides shareable URL, export/import, screenshot, and local saves.
 *
 * @module components/features/sharing/SharePanel
 *
 * @remarks
 * Layout Structure:
 * - Header with title and close button
 * - Share URL section with copy button
 * - Action buttons (Export, Screenshot, Import)
 * - Local saves section
 *
 * Features:
 * - Copy shareable link
 * - Export/import JSON configurations
 * - Take screenshots
 * - Save/load locally
 * - Full accessibility support
 *
 * @example
 * <SharePanel />
 * <SharePanel onClose={() => setOpen(false)} />
 */

'use client'

import type React from 'react'
import { useCallback, useState, memo } from 'react'
import { useShareableUrl } from '@/lib/hooks/use-url-state'
import { useConfigStore } from '@/lib/store/config-store'
import { selectConfig } from '@/lib/store/selectors'
import {
  copyToClipboard,
  saveConfigLocally,
  getSaveIndex,
  loadConfigLocally,
  deleteSaveLocally,
  type SaveSlot,
} from '@/lib/utils/export'
import { useToast } from '@/components/ui/hooks'
import { ExportButton } from './ExportButton'
import { ScreenshotButton } from './ScreenshotButton'
import { ImportDialog } from './ImportDialog'

// ============================================================================
// Types
// ============================================================================

/**
 * SharePanel component props.
 */
interface SharePanelProps {
  /** Callback to close the panel */
  onClose?: () => void
  /** Custom class names */
  className?: string
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Panel header with title and close button.
 */
function PanelHeader({
  onClose,
}: {
  onClose: (() => void) | undefined
}): React.JSX.Element {
  return (
    <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        Share & Export
      </h2>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500"
          aria-label="Close panel"
          title="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </header>
  )
}

/**
 * Shareable URL section with copy button.
 */
function ShareUrlSection(): React.JSX.Element {
  const shareUrl = useShareableUrl()
  const { showToast } = useToast()
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    const success = await copyToClipboard(shareUrl)
    if (success) {
      setCopied(true)
      showToast({ message: 'Link copied to clipboard', type: 'success', duration: 2000 })
      setTimeout(() => setCopied(false), 2000)
    } else {
      showToast({ message: 'Failed to copy link', type: 'error' })
    }
  }, [shareUrl, showToast])

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
        Shareable Link
      </label>
      <div className="flex gap-2">
        <input
          type="text"
          value={shareUrl}
          readOnly
          className="
            flex-1 px-3 py-2
            text-sm font-mono
            text-gray-700 dark:text-gray-300
            bg-gray-50 dark:bg-gray-900
            border border-gray-300 dark:border-gray-600
            rounded-lg
            truncate
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
          aria-label="Shareable URL"
          onClick={(e) => (e.target as HTMLInputElement).select()}
        />
        <button
          type="button"
          onClick={handleCopy}
          className={`
            px-3 py-2
            text-sm font-medium
            rounded-lg
            transition-all duration-100
            active:scale-[0.98]
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            ${copied
              ? 'text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700'
              : 'text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 active:bg-gray-100 dark:active:bg-gray-600'
            }
          `.trim().replace(/\s+/g, ' ')}
          aria-label={copied ? 'Link copied' : 'Copy link'}
        >
          {copied ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  )
}

/**
 * Local saves section.
 */
function LocalSavesSection(): React.JSX.Element {
  const config = useConfigStore(selectConfig)
  const applyConfig = useConfigStore((s) => s.applyConfig)
  const { showToast } = useToast()

  const [saves, setSaves] = useState<SaveSlot[]>(() => getSaveIndex())
  const [saveName, setSaveName] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Refresh saves list
  const refreshSaves = useCallback(() => {
    setSaves(getSaveIndex())
  }, [])

  // Handle save
  const handleSave = useCallback(() => {
    if (!saveName.trim()) return

    setIsSaving(true)
    const result = saveConfigLocally(saveName.trim(), config)
    setIsSaving(false)

    if (result.success) {
      showToast({ message: `Saved as "${saveName.trim()}"`, type: 'success', duration: 3000 })
      setSaveName('')
      refreshSaves()
    } else {
      showToast({ message: result.error, type: 'error' })
    }
  }, [saveName, config, showToast, refreshSaves])

  // Handle load
  const handleLoad = useCallback(
    (slotId: string) => {
      const result = loadConfigLocally(slotId)
      if (result.success) {
        applyConfig(result.config)
        showToast({ message: 'Configuration loaded', type: 'success', duration: 2000 })
      } else {
        showToast({ message: result.error, type: 'error' })
      }
    },
    [applyConfig, showToast]
  )

  // Handle delete
  const handleDelete = useCallback(
    (slotId: string) => {
      const success = deleteSaveLocally(slotId)
      if (success) {
        showToast({ message: 'Save deleted', type: 'info', duration: 2000 })
        refreshSaves()
      } else {
        showToast({ message: 'Failed to delete save', type: 'error' })
      }
    },
    [showToast, refreshSaves]
  )

  // Handle Enter key in save name input
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && saveName.trim()) {
        handleSave()
      }
    },
    [saveName, handleSave]
  )

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Local Saves
      </h3>

      {/* Save input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={saveName}
          onChange={(e) => setSaveName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Save name..."
          maxLength={100}
          className="
            flex-1 px-3 py-2
            text-sm
            text-gray-700 dark:text-gray-300
            bg-gray-50 dark:bg-gray-900
            border border-gray-300 dark:border-gray-600
            rounded-lg
            placeholder-gray-400 dark:placeholder-gray-500
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
          aria-label="Save name"
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={!saveName.trim() || isSaving}
          className="
            px-3 py-2
            text-sm font-medium text-white
            bg-blue-600 hover:bg-blue-700
            active:bg-blue-800
            disabled:bg-gray-300 dark:disabled:bg-gray-700
            disabled:cursor-not-allowed
            rounded-lg
            transition-all duration-100
            active:scale-[0.98]
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
          aria-label="Save configuration"
        >
          Save
        </button>
      </div>

      {/* Saves list */}
      {saves.length > 0 ? (
        <ul className="space-y-1 max-h-48 overflow-y-auto" role="list" aria-label="Saved configurations">
          {saves.map((slot) => (
            <li
              key={slot.id}
              className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-900 rounded-lg group"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                  {slot.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(slot.savedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={() => handleLoad(slot.id)}
                  className="
                    p-1.5 rounded
                    text-blue-600 dark:text-blue-400
                    hover:bg-blue-50 dark:hover:bg-blue-900/30
                    focus:outline-none focus:ring-2 focus:ring-blue-500
                    transition-colors
                  "
                  aria-label={`Load "${slot.name}"`}
                  title="Load"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(slot.id)}
                  className="
                    p-1.5 rounded
                    text-red-600 dark:text-red-400
                    hover:bg-red-50 dark:hover:bg-red-900/30
                    focus:outline-none focus:ring-2 focus:ring-red-500
                    transition-colors
                  "
                  aria-label={`Delete "${slot.name}"`}
                  title="Delete"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400 italic py-2">
          No saved configurations yet.
        </p>
      )}
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * Main share panel with all sharing and export features.
 *
 * @param props - Component props
 * @returns Rendered share panel
 */
function SharePanelComponent({
  onClose,
  className = '',
}: SharePanelProps): React.JSX.Element {
  const [importOpen, setImportOpen] = useState(false)

  const handleImportOpen = useCallback(() => {
    setImportOpen(true)
  }, [])

  const handleImportClose = useCallback(() => {
    setImportOpen(false)
  }, [])

  return (
    <section
      className={`flex flex-col h-full w-full bg-white dark:bg-gray-900 ${className}`}
      aria-label="Share & Export Panel"
      role="region"
    >
      {/* Header */}
      <PanelHeader onClose={onClose} />

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {/* Share URL */}
        <ShareUrlSection />

        {/* Action buttons */}
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Actions
          </h3>
          <div className="flex flex-wrap gap-2">
            <ExportButton />
            <ScreenshotButton />
            <button
              type="button"
              onClick={handleImportOpen}
              className="
                inline-flex items-center gap-2
                px-3 py-2
                text-sm font-medium
                text-gray-700 dark:text-gray-300
                bg-white dark:bg-gray-800
                border border-gray-300 dark:border-gray-600
                hover:bg-gray-50 dark:hover:bg-gray-700
                active:bg-gray-100 dark:active:bg-gray-600
                rounded-lg
                transition-all duration-100
                active:scale-[0.98]
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              "
              aria-label="Import configuration from file"
              title="Import configuration"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              <span>Import</span>
            </button>
          </div>
        </div>

        {/* Local saves */}
        <LocalSavesSection />
      </div>

      {/* Import dialog */}
      <ImportDialog
        open={importOpen}
        onClose={handleImportClose}
        onImport={undefined}
      />
    </section>
  )
}

/**
 * Memoized SharePanel.
 */
export const SharePanel = memo(SharePanelComponent)
SharePanel.displayName = 'SharePanel'

export default SharePanel
