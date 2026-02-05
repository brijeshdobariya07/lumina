/**
 * Export Button Component
 *
 * Downloads the current configuration as a versioned JSON file.
 *
 * @module components/features/sharing/ExportButton
 *
 * @remarks
 * Features:
 * - Exports current config as JSON
 * - Timestamped filenames
 * - Toast feedback on success/failure
 * - Accessible button with label
 *
 * @example
 * <ExportButton />
 */

'use client'

import type React from 'react'
import { useCallback, memo } from 'react'
import { useConfigStore } from '@/lib/store/config-store'
import { selectConfig } from '@/lib/store/selectors'
import { exportConfigToJSON, downloadFile } from '@/lib/utils/export'
import { useToast } from '@/components/ui/hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * ExportButton component props.
 */
interface ExportButtonProps {
  /** Custom class names */
  className?: string
  /** Whether button is compact (icon only) */
  compact?: boolean
}

// ============================================================================
// Component
// ============================================================================

/**
 * Button to export the current configuration as a JSON file.
 *
 * @param props - Component props
 * @returns Rendered export button
 */
function ExportButtonComponent({
  className = '',
  compact = false,
}: ExportButtonProps): React.JSX.Element {
  const config = useConfigStore(selectConfig)
  const { showToast } = useToast()

  const handleExport = useCallback(() => {
    try {
      const json = exportConfigToJSON(config)
      const timestamp = new Date().toISOString().slice(0, 10)
      const filename = `lumina-config-${timestamp}.json`

      downloadFile(json, filename, 'application/json')

      showToast({
        message: 'Configuration exported successfully',
        type: 'success',
        duration: 3000,
      })
    } catch {
      showToast({
        message: 'Failed to export configuration',
        type: 'error',
      })
    }
  }, [config, showToast])

  return (
    <button
      type="button"
      onClick={handleExport}
      className={`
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
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      aria-label="Export configuration as JSON"
      title="Export configuration"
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
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
        />
      </svg>
      {!compact && <span>Export</span>}
    </button>
  )
}

export const ExportButton = memo(ExportButtonComponent)
ExportButton.displayName = 'ExportButton'

export default ExportButton
