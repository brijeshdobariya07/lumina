/**
 * Screenshot Button Component
 *
 * Captures the 3D canvas and downloads as a PNG image.
 *
 * @module components/features/sharing/ScreenshotButton
 *
 * @remarks
 * Features:
 * - WebGL canvas capture
 * - Configurable resolution (1x-4x)
 * - Loading state during capture
 * - Toast feedback
 * - Accessible button
 *
 * @example
 * <ScreenshotButton />
 * <ScreenshotButton scale={4} />
 */

'use client'

import type React from 'react'
import { useCallback, useState, memo } from 'react'
import { takeAndDownloadScreenshot } from '@/lib/utils/screenshot'
import { useToast } from '@/components/ui/hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * ScreenshotButton component props.
 */
interface ScreenshotButtonProps {
  /** Resolution scale (1-4, default: 2) */
  scale?: number
  /** Custom class names */
  className?: string
  /** Whether button is compact (icon only) */
  compact?: boolean
}

// ============================================================================
// Component
// ============================================================================

/**
 * Button to capture a screenshot of the 3D product viewer.
 *
 * @param props - Component props
 * @returns Rendered screenshot button
 */
function ScreenshotButtonComponent({
  scale = 2,
  className = '',
  compact = false,
}: ScreenshotButtonProps): React.JSX.Element {
  const [isCapturing, setIsCapturing] = useState(false)
  const { showToast } = useToast()

  const handleScreenshot = useCallback(async () => {
    if (isCapturing) return

    setIsCapturing(true)

    try {
      const timestamp = new Date().toISOString().slice(0, 10)
      const filename = `lumina-product-${timestamp}.png`

      const result = await takeAndDownloadScreenshot({ scale }, filename)

      if (result.success) {
        showToast({
          message: 'Screenshot saved',
          type: 'success',
          duration: 3000,
        })
      } else {
        showToast({
          message: result.error ?? 'Screenshot failed',
          type: 'error',
        })
      }
    } catch {
      showToast({
        message: 'Failed to capture screenshot',
        type: 'error',
      })
    } finally {
      setIsCapturing(false)
    }
  }, [scale, isCapturing, showToast])

  return (
    <button
      type="button"
      onClick={handleScreenshot}
      disabled={isCapturing}
      className={`
        inline-flex items-center gap-2
        px-3 py-2
        text-sm font-medium
        text-gray-700 dark:text-gray-300
        bg-white dark:bg-gray-800
        border border-gray-300 dark:border-gray-600
        hover:bg-gray-50 dark:hover:bg-gray-700
        active:bg-gray-100 dark:active:bg-gray-600
        disabled:opacity-50 disabled:cursor-not-allowed
        rounded-lg
        transition-all duration-100
        active:scale-[0.98]
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      aria-label="Take screenshot of product"
      title="Take screenshot"
    >
      {isCapturing ? (
        <svg
          className="w-4 h-4 animate-spin"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      ) : (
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
            d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      )}
      {!compact && <span>{isCapturing ? 'Capturing...' : 'Screenshot'}</span>}
    </button>
  )
}

export const ScreenshotButton = memo(ScreenshotButtonComponent)
ScreenshotButton.displayName = 'ScreenshotButton'

export default ScreenshotButton
