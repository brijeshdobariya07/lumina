/**
 * Import Dialog Component
 *
 * Allows users to import configurations from JSON files
 * with preview and confirmation before applying.
 *
 * @module components/features/sharing/ImportDialog
 *
 * @remarks
 * Features:
 * - File picker for JSON files
 * - Zod validation before preview
 * - Config diff preview
 * - Confirmation required before apply
 * - Error display for invalid files
 * - Accessible dialog pattern
 *
 * @example
 * <ImportDialog
 *   open={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   onImport={handleImport}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useState, useRef, memo } from 'react'
import { importConfigFromFile, formatConfigPreview, getConfigDifferences } from '@/lib/utils/export'
import { useConfigStore } from '@/lib/store/config-store'
import { selectConfig } from '@/lib/store/selectors'
import { useToast } from '@/components/ui/hooks'
import type { ProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * ImportDialog component props.
 */
interface ImportDialogProps {
  /** Whether the dialog is open */
  open: boolean
  /** Close handler */
  onClose: () => void
  /** Import handler (called after user confirms) */
  onImport: ((config: ProductConfig) => void) | undefined
  /** Custom class names */
  className?: string
}

/**
 * Internal import state.
 */
type ImportState =
  | { stage: 'idle' }
  | { stage: 'preview'; config: ProductConfig; version: string; filename: string }
  | { stage: 'error'; error: string }

// ============================================================================
// Component
// ============================================================================

/**
 * Dialog for importing configuration files with preview.
 *
 * @param props - Component props
 * @returns Rendered import dialog
 */
function ImportDialogComponent({
  open,
  onClose,
  onImport,
  className = '',
}: ImportDialogProps): React.JSX.Element | null {
  const currentConfig = useConfigStore(selectConfig)
  const applyConfig = useConfigStore((s) => s.applyConfig)
  const { showToast } = useToast()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [importState, setImportState] = useState<ImportState>({ stage: 'idle' })

  // Handle file selection
  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      const result = await importConfigFromFile(file)

      if (result.success) {
        setImportState({
          stage: 'preview',
          config: result.data,
          version: result.version,
          filename: file.name,
        })
      } else {
        setImportState({ stage: 'error', error: result.error })
      }

      // Reset file input for re-selection
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    },
    []
  )

  // Handle import confirmation
  const handleConfirm = useCallback(() => {
    if (importState.stage !== 'preview') return

    const { config } = importState

    if (onImport) {
      onImport(config)
    } else {
      applyConfig(config)
    }

    showToast({
      message: 'Configuration imported successfully',
      type: 'success',
      duration: 3000,
    })

    setImportState({ stage: 'idle' })
    onClose()
  }, [importState, onImport, applyConfig, showToast, onClose])

  // Handle close/cancel
  const handleClose = useCallback(() => {
    setImportState({ stage: 'idle' })
    onClose()
  }, [onClose])

  // Handle browse click
  const handleBrowse = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  if (!open) return null

  // Get changes preview
  const changes =
    importState.stage === 'preview'
      ? getConfigDifferences(currentConfig, importState.config)
      : []

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-dialog-title"
      className={`
        fixed inset-0 z-50
        flex items-center justify-center
        p-4
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Dialog panel */}
      <div
        className="
          relative z-10
          w-full max-w-lg
          bg-white dark:bg-gray-800
          rounded-xl shadow-2xl
          animate-scale-in
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2
            id="import-dialog-title"
            className="text-lg font-semibold text-gray-900 dark:text-gray-100"
          >
            Import Configuration
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="
              p-1 rounded-md
              text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
              hover:bg-gray-100 dark:hover:bg-gray-700
              active:bg-gray-200 dark:active:bg-gray-600
              focus:outline-none focus:ring-2 focus:ring-gray-500
              transition-all duration-100
              active:scale-95
            "
            aria-label="Close dialog"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4">
          {/* File input (hidden) */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Select configuration file"
          />

          {/* Idle state - file picker */}
          {importState.stage === 'idle' && (
            <div className="text-center py-6">
              <svg
                className="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Select a Lumina configuration file (.json) to import
              </p>
              <button
                type="button"
                onClick={handleBrowse}
                className="
                  px-4 py-2
                  text-sm font-medium
                  text-white
                  bg-blue-600 hover:bg-blue-700
                  active:bg-blue-800
                  rounded-lg
                  transition-all duration-100
                  active:scale-[0.98]
                  focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                "
              >
                Browse Files
              </button>
            </div>
          )}

          {/* Error state */}
          {importState.stage === 'error' && (
            <div className="py-4">
              <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <svg
                  className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-red-800 dark:text-red-200">
                    Import Failed
                  </p>
                  <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                    {importState.error}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleBrowse}
                className="
                  mt-4 px-4 py-2
                  text-sm font-medium
                  text-gray-700 dark:text-gray-300
                  bg-gray-100 dark:bg-gray-700
                  hover:bg-gray-200 dark:hover:bg-gray-600
                  active:bg-gray-300 dark:active:bg-gray-500
                  rounded-lg
                  transition-all duration-100
                  active:scale-[0.98]
                  focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                "
              >
                Try Another File
              </button>
            </div>
          )}

          {/* Preview state */}
          {importState.stage === 'preview' && (
            <div className="py-2">
              {/* File info */}
              <div className="flex items-center gap-2 mb-4 text-sm text-gray-600 dark:text-gray-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>{importState.filename}</span>
                <span className="text-gray-400">v{importState.version}</span>
              </div>

              {/* Config preview */}
              <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg mb-4">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">
                  Configuration Preview
                </p>
                <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                  {formatConfigPreview(importState.config)}
                </pre>
              </div>

              {/* Changes summary */}
              {changes.length > 0 && (
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-300 mb-1">
                    {changes.length} field{changes.length !== 1 ? 's' : ''} will change:
                  </p>
                  <p className="text-sm text-amber-600 dark:text-amber-400">
                    {changes.join(', ')}
                  </p>
                </div>
              )}

              {changes.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">
                  No changes from current configuration.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {importState.stage === 'preview' && (
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={handleClose}
              className="
                px-4 py-2
                text-sm font-medium
                text-gray-700 dark:text-gray-300
                bg-gray-100 dark:bg-gray-700
                hover:bg-gray-200 dark:hover:bg-gray-600
                active:bg-gray-300 dark:active:bg-gray-500
                rounded-lg
                focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
                transition-all duration-100
                active:scale-[0.98]
              "
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="
                px-4 py-2
                text-sm font-medium text-white
                bg-blue-600 hover:bg-blue-700
                active:bg-blue-800
                rounded-lg
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                transition-all duration-100
                active:scale-[0.98]
              "
            >
              Apply Configuration
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export const ImportDialog = memo(ImportDialogComponent)
ImportDialog.displayName = 'ImportDialog'

export default ImportDialog
