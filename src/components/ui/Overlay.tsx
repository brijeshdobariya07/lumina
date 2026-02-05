/**
 * Global Overlay Component
 *
 * Full-screen overlay for blocking operations.
 * Used during app initialization, major AI processing, etc.
 *
 * @module components/ui/Overlay
 *
 * @remarks
 * Features:
 * - Covers entire viewport
 * - Displays spinner and optional message
 * - Optionally dismissible
 * - Prevents background interaction
 * - Accessible (focus trap, ARIA)
 *
 * @example
 * // In your layout or app root
 * <FeedbackProvider>
 *   <App />
 *   <GlobalOverlay />
 * </FeedbackProvider>
 *
 * // In any component
 * const { showOverlay, hideOverlay } = useOverlay();
 * showOverlay('Processing...');
 * // Later...
 * hideOverlay();
 */

'use client'

import type React from 'react'
import { memo, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useOverlay, useReducedMotion, useFocusTrap } from './hooks'
import { Spinner } from './Loader'

// ============================================================================
// Types
// ============================================================================

/**
 * Global overlay props.
 */
interface GlobalOverlayProps {
  /** Custom class names */
  className?: string
}

/**
 * Standalone overlay props for direct usage.
 */
interface OverlayProps {
  /** Whether overlay is visible */
  visible: boolean
  /** Optional message */
  message?: string | null
  /** Whether dismissible */
  dismissible?: boolean
  /** Dismiss handler */
  onDismiss?: () => void
  /** Custom class names */
  className?: string
  /** Children (alternative to message) */
  children?: React.ReactNode
}

// ============================================================================
// Standalone Overlay
// ============================================================================

/**
 * Standalone overlay component for direct usage.
 *
 * Use this when you need more control over the overlay state.
 *
 * @param props - Component props
 * @returns Rendered overlay or null
 *
 * @example
 * <Overlay visible={isLoading} message="Loading..." />
 */
function OverlayComponent({
  visible,
  message,
  dismissible = false,
  onDismiss,
  className = '',
  children,
}: OverlayProps): React.JSX.Element | null {
  const overlayRef = useRef<HTMLDivElement>(null)
  const prefersReducedMotion = useReducedMotion()

  // Focus trap when visible
  useFocusTrap(overlayRef, visible)

  // Lock body scroll when visible
  useEffect(() => {
    if (!visible) return undefined
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [visible])

  // Handle escape key
  useEffect(() => {
    if (!visible || !dismissible) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [visible, dismissible, onDismiss])

  if (!visible || typeof document === 'undefined') {
    return null
  }

  const handleBackdropClick = () => {
    if (dismissible) {
      onDismiss?.()
    }
  }

  return createPortal(
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={message ?? 'Loading'}
      className={`
        fixed inset-0 z-50
        flex items-center justify-center
        bg-black/50 backdrop-blur-sm
        ${prefersReducedMotion ? '' : 'animate-fade-in'}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      onClick={handleBackdropClick}
    >
      <div
        className={`
          flex flex-col items-center gap-4
          p-8 rounded-xl
          bg-white dark:bg-gray-800
          shadow-2xl
          ${prefersReducedMotion ? '' : 'animate-scale-in'}
        `.trim().replace(/\s+/g, ' ')}
        onClick={(e) => e.stopPropagation()}
      >
        {children || (
          <>
            <Spinner size="lg" label={message ?? 'Loading'} />
            {message && (
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {message}
              </p>
            )}
          </>
        )}

        {dismissible && (
          <button
            type="button"
            onClick={onDismiss}
            className="
              mt-2 px-4 py-2
              text-sm font-medium
              text-gray-600 dark:text-gray-400
              hover:text-gray-900 dark:hover:text-gray-100
              focus:outline-none focus:ring-2 focus:ring-gray-500
              transition-colors
            "
          >
            Cancel
          </button>
        )}
      </div>
    </div>,
    document.body
  )
}

export const Overlay = memo(OverlayComponent)
Overlay.displayName = 'Overlay'

// ============================================================================
// Global Overlay (Context-connected)
// ============================================================================

/**
 * Context-connected global overlay.
 *
 * Automatically shows/hides based on FeedbackProvider state.
 *
 * @param props - Component props
 * @returns Rendered overlay or null
 *
 * @example
 * <FeedbackProvider>
 *   <App />
 *   <GlobalOverlay />
 * </FeedbackProvider>
 */
function GlobalOverlayComponent({
  className = '',
}: GlobalOverlayProps): React.JSX.Element | null {
  const { overlay, hideOverlay } = useOverlay()

  return (
    <Overlay
      visible={overlay.visible}
      message={overlay.message}
      dismissible={overlay.dismissible}
      onDismiss={hideOverlay}
      className={className}
    />
  )
}

export const GlobalOverlay = memo(GlobalOverlayComponent)
GlobalOverlay.displayName = 'GlobalOverlay'

// ============================================================================
// Loading Screen
// ============================================================================

/**
 * Full-page loading screen for app initialization.
 */
interface LoadingScreenProps {
  /** Loading message */
  message?: string
  /** Progress (0-100) */
  progress?: number
  /** Whether to show progress bar */
  showProgress?: boolean
  /** Custom class names */
  className?: string
}

/**
 * Full-page loading screen.
 *
 * Use for initial app load or major transitions.
 *
 * @param props - Component props
 * @returns Rendered loading screen
 *
 * @example
 * <LoadingScreen message="Initializing..." progress={45} showProgress />
 */
function LoadingScreenComponent({
  message = 'Loading...',
  progress,
  showProgress = false,
  className = '',
}: LoadingScreenProps): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className={`
        fixed inset-0 z-50
        flex flex-col items-center justify-center
        bg-white dark:bg-gray-900
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Logo placeholder */}
      <div
        className={`
          w-16 h-16 mb-6
          rounded-full
          bg-gradient-to-br from-blue-500 to-purple-600
          flex items-center justify-center
          ${prefersReducedMotion ? '' : 'animate-pulse'}
        `.trim().replace(/\s+/g, ' ')}
      >
        <svg
          className="w-8 h-8 text-white"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
      </div>

      {/* Spinner */}
      <Spinner size="lg" className="mb-4" />

      {/* Message */}
      <p className="text-gray-700 dark:text-gray-300 text-sm font-medium mb-4">
        {message}
      </p>

      {/* Progress bar */}
      {showProgress && progress !== undefined && (
        <div className="w-48">
          <div className="h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
            {Math.round(progress)}%
          </p>
        </div>
      )}
    </div>
  )
}

export const LoadingScreen = memo(LoadingScreenComponent)
LoadingScreen.displayName = 'LoadingScreen'

export default Overlay
