/**
 * Toast Notification Components
 *
 * Auto-dismissing, stackable notifications for user feedback.
 * Supports success, error, warning, and info types.
 *
 * @module components/ui/Toast
 *
 * @remarks
 * Features:
 * - Auto-dismiss with configurable duration
 * - Stackable notifications
 * - Configurable position
 * - Optional action buttons
 * - Accessible (ARIA live regions)
 * - Respects reduced motion
 *
 * @example
 * // In your layout or app root
 * <FeedbackProvider>
 *   <App />
 *   <ToastContainer />
 * </FeedbackProvider>
 *
 * // In any component
 * const { showToast } = useToast();
 * showToast({ message: 'Saved!', type: 'success' });
 */

'use client'

import type React from 'react'
import { memo, useCallback, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useToast, useReducedMotion, type Toast, type ToastPosition } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * Toast container props.
 */
interface ToastContainerProps {
  /** Maximum visible toasts */
  maxVisible?: number
  /** Custom class names */
  className?: string
}

/**
 * Individual toast props.
 */
interface ToastItemProps {
  /** Toast data */
  toast: Toast
  /** Dismiss handler */
  onDismiss: (id: string) => void
}

// ============================================================================
// Styling
// ============================================================================

const TOAST_POSITION_CLASSES: Record<ToastPosition, string> = {
  'top-right': 'top-4 right-4',
  'top-left': 'top-4 left-4',
  'bottom-right': 'bottom-4 right-4',
  'bottom-left': 'bottom-4 left-4',
  'top-center': 'top-4 left-1/2 -translate-x-1/2',
  'bottom-center': 'bottom-4 left-1/2 -translate-x-1/2',
}

const TOAST_TYPE_STYLES = {
  success: {
    bg: 'bg-green-50 dark:bg-green-900/30',
    border: 'border-green-200 dark:border-green-800',
    text: 'text-green-800 dark:text-green-200',
    icon: (
      <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
      </svg>
    ),
  },
  error: {
    bg: 'bg-red-50 dark:bg-red-900/30',
    border: 'border-red-200 dark:border-red-800',
    text: 'text-red-800 dark:text-red-200',
    icon: (
      <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
  },
  warning: {
    bg: 'bg-amber-50 dark:bg-amber-900/30',
    border: 'border-amber-200 dark:border-amber-800',
    text: 'text-amber-800 dark:text-amber-200',
    icon: (
      <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  info: {
    bg: 'bg-blue-50 dark:bg-blue-900/30',
    border: 'border-blue-200 dark:border-blue-800',
    text: 'text-blue-800 dark:text-blue-200',
    icon: (
      <svg className="w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
} as const

// ============================================================================
// Toast Item
// ============================================================================

/**
 * Individual toast notification.
 */
function ToastItemComponent({ toast, onDismiss }: ToastItemProps): React.JSX.Element {
  const { id, message, type, action } = toast
  const prefersReducedMotion = useReducedMotion()
  const [isExiting, setIsExiting] = useState(false)
  const styles = TOAST_TYPE_STYLES[type]

  const handleDismiss = useCallback(() => {
    if (prefersReducedMotion) {
      onDismiss(id)
      return
    }
    setIsExiting(true)
    // Wait for exit animation before removing
    setTimeout(() => {
      onDismiss(id)
    }, 200)
  }, [id, onDismiss, prefersReducedMotion])

  const handleActionClick = useCallback(() => {
    action?.onClick()
    handleDismiss()
  }, [action, handleDismiss])

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`
        flex items-start gap-3
        min-w-[300px] max-w-md
        px-4 py-3
        ${styles.bg} ${styles.border}
        border rounded-lg shadow-lg
        ${prefersReducedMotion ? '' : isExiting ? 'animate-slide-out-right' : 'animate-slide-in-right'}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Icon */}
      <div className="flex-shrink-0 mt-0.5">
        {styles.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${styles.text}`}>
          {message}
        </p>

        {/* Action button */}
        {action && (
          <button
            type="button"
            onClick={handleActionClick}
            className={`
              mt-2 text-sm font-medium underline
              hover:no-underline focus:outline-none focus:ring-2 focus:ring-offset-2
              ${styles.text}
            `.trim().replace(/\s+/g, ' ')}
          >
            {action.label}
          </button>
        )}
      </div>

      {/* Dismiss button */}
      <button
        type="button"
        onClick={handleDismiss}
        className={`
          flex-shrink-0 p-1 rounded
          hover:bg-gray-200 dark:hover:bg-gray-700
          focus:outline-none focus:ring-2 focus:ring-gray-500
          transition-colors
        `.trim().replace(/\s+/g, ' ')}
        aria-label="Dismiss notification"
      >
        <svg
          className="w-4 h-4 text-gray-500 dark:text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

const ToastItem = memo(ToastItemComponent)
ToastItem.displayName = 'ToastItem'

// ============================================================================
// Toast Container
// ============================================================================

/**
 * Container for rendering toast notifications.
 *
 * Uses React portal to render at document body.
 * Must be rendered within FeedbackProvider.
 *
 * @param props - Component props
 * @returns Rendered toast container (portal)
 *
 * @example
 * <FeedbackProvider>
 *   <App />
 *   <ToastContainer maxVisible={5} />
 * </FeedbackProvider>
 */
function ToastContainerComponent({
  maxVisible = 5,
  className = '',
}: ToastContainerProps): React.JSX.Element | null {
  const { toasts, dismissToast, toastPosition } = useToast()

  // Track client mount without setState-in-effect (hydration-safe)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  // Only show last N toasts
  const visibleToasts = toasts.slice(-maxVisible)

  // Don't render until mounted on client (prevents hydration mismatch)
  if (!mounted) {
    return null
  }

  const positionClass = TOAST_POSITION_CLASSES[toastPosition]

  return createPortal(
    <div
      aria-live="polite"
      aria-label="Notifications"
      className={`
        fixed z-50
        ${positionClass}
        flex flex-col gap-2
        pointer-events-none
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {visibleToasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} onDismiss={dismissToast} />
        </div>
      ))}
    </div>,
    document.body
  )
}

export const ToastContainer = memo(ToastContainerComponent)
ToastContainer.displayName = 'ToastContainer'

export default ToastContainer
