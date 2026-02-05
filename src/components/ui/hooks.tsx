/**
 * UI Feedback Hooks
 *
 * Centralized state management for overlay, toast, and modal components.
 * Provides a clean API for triggering feedback from anywhere in the app.
 *
 * @module components/ui/hooks
 *
 * @remarks
 * Features:
 * - Toast notification queue with auto-dismiss
 * - Global overlay state
 * - Modal stack management
 * - Banner visibility control
 *
 * @example
 * const { showToast } = useToast();
 * showToast({ message: 'Saved successfully', type: 'success' });
 */

'use client'

import { createContext, useContext, useCallback, useState, useRef, useEffect } from 'react'
import type React from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * Toast notification types.
 */
export type ToastType = 'success' | 'error' | 'warning' | 'info'

/**
 * Toast position options.
 */
export type ToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center'

/**
 * Toast notification data.
 */
export interface Toast {
  /** Unique identifier */
  id: string
  /** Toast message */
  message: string
  /** Toast type (affects styling) */
  type: ToastType
  /** Auto-dismiss duration in ms (0 = no auto-dismiss) */
  duration: number
  /** Optional action button */
  action: {
    label: string
    onClick: () => void
  } | undefined
}

/**
 * Toast creation options.
 */
export interface ToastOptions {
  /** Toast message */
  message: string
  /** Toast type */
  type?: ToastType
  /** Duration in ms (default: 5000) */
  duration?: number
  /** Optional action */
  action?: Toast['action']
}

/**
 * Banner notification data.
 */
export interface Banner {
  /** Unique identifier */
  id: string
  /** Banner message */
  message: string
  /** Banner type */
  type: 'info' | 'warning' | 'error'
  /** Whether user can dismiss */
  dismissible: boolean
}

/**
 * Global overlay state.
 */
export interface OverlayState {
  /** Whether overlay is visible */
  visible: boolean
  /** Optional message to display */
  message: string | null
  /** Whether overlay can be dismissed */
  dismissible: boolean
}

/**
 * Modal configuration.
 */
export interface ModalConfig {
  /** Unique identifier */
  id: string
  /** Modal title */
  title: string
  /** Modal content */
  content: React.ReactNode
  /** Confirm button label */
  confirmLabel?: string
  /** Cancel button label */
  cancelLabel?: string
  /** Confirm callback */
  onConfirm?: () => void
  /** Cancel callback */
  onCancel?: () => void
  /** Whether modal is dismissible via backdrop click */
  dismissible?: boolean
}

// ============================================================================
// Context
// ============================================================================

interface FeedbackContextValue {
  // Toast
  toasts: Toast[]
  showToast: (options: ToastOptions) => string
  dismissToast: (id: string) => void
  toastPosition: ToastPosition
  setToastPosition: (position: ToastPosition) => void

  // Overlay
  overlay: OverlayState
  showOverlay: (message?: string, dismissible?: boolean) => void
  hideOverlay: () => void

  // Banner
  banners: Banner[]
  showBanner: (message: string, type?: Banner['type'], dismissible?: boolean) => string
  dismissBanner: (id: string) => void

  // Modal
  modals: ModalConfig[]
  showModal: (config: Omit<ModalConfig, 'id'>) => string
  closeModal: (id: string) => void
  closeAllModals: () => void
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null)

// ============================================================================
// Provider
// ============================================================================

/**
 * Feedback provider props.
 */
interface FeedbackProviderProps {
  children: React.ReactNode
  /** Default toast position */
  defaultToastPosition?: ToastPosition
}

/**
 * Generate unique ID for notifications.
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Provider component for feedback UI state.
 *
 * Wrap your app with this provider to enable toast, overlay, banner, and modal functionality.
 *
 * @example
 * <FeedbackProvider>
 *   <App />
 *   <ToastContainer />
 *   <OverlayPortal />
 * </FeedbackProvider>
 */
export function FeedbackProvider({
  children,
  defaultToastPosition = 'top-right',
}: FeedbackProviderProps): React.JSX.Element {
  // Toast state
  const [toasts, setToasts] = useState<Toast[]>([])
  const [toastPosition, setToastPosition] = useState<ToastPosition>(defaultToastPosition)
  const toastTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map())

  // Overlay state
  const [overlay, setOverlay] = useState<OverlayState>({
    visible: false,
    message: null,
    dismissible: false,
  })

  // Banner state
  const [banners, setBanners] = useState<Banner[]>([])

  // Modal state
  const [modals, setModals] = useState<ModalConfig[]>([])

  // Cleanup timeouts on unmount
  useEffect(() => {
    const timeouts = toastTimeoutsRef.current
    return () => {
      timeouts.forEach((timeout) => clearTimeout(timeout))
    }
  }, [])

  // Toast functions
  const showToast = useCallback((options: ToastOptions): string => {
    const id = generateId()
    const duration = options.duration ?? 5000

    const toast: Toast = {
      id,
      message: options.message,
      type: options.type ?? 'info',
      duration,
      action: options.action,
    }

    setToasts((prev) => [...prev, toast])

    // Auto-dismiss if duration > 0
    if (duration > 0) {
      const timeout = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
        toastTimeoutsRef.current.delete(id)
      }, duration)
      toastTimeoutsRef.current.set(id, timeout)
    }

    return id
  }, [])

  const dismissToast = useCallback((id: string) => {
    // Clear timeout if exists
    const timeout = toastTimeoutsRef.current.get(id)
    if (timeout) {
      clearTimeout(timeout)
      toastTimeoutsRef.current.delete(id)
    }
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // Overlay functions
  const showOverlay = useCallback((message?: string, dismissible = false) => {
    setOverlay({
      visible: true,
      message: message ?? null,
      dismissible,
    })
  }, [])

  const hideOverlay = useCallback(() => {
    setOverlay({
      visible: false,
      message: null,
      dismissible: false,
    })
  }, [])

  // Banner functions
  const showBanner = useCallback((message: string, type: Banner['type'] = 'info', dismissible = true): string => {
    const id = generateId()
    const banner: Banner = { id, message, type, dismissible }
    setBanners((prev) => [...prev, banner])
    return id
  }, [])

  const dismissBanner = useCallback((id: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== id))
  }, [])

  // Modal functions
  const showModal = useCallback((config: Omit<ModalConfig, 'id'>): string => {
    const id = generateId()
    const modal: ModalConfig = { ...config, id }
    setModals((prev) => [...prev, modal])
    return id
  }, [])

  const closeModal = useCallback((id: string) => {
    setModals((prev) => prev.filter((m) => m.id !== id))
  }, [])

  const closeAllModals = useCallback(() => {
    setModals([])
  }, [])

  const value: FeedbackContextValue = {
    toasts,
    showToast,
    dismissToast,
    toastPosition,
    setToastPosition,
    overlay,
    showOverlay,
    hideOverlay,
    banners,
    showBanner,
    dismissBanner,
    modals,
    showModal,
    closeModal,
    closeAllModals,
  }

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook to access feedback context.
 *
 * @throws Error if used outside FeedbackProvider
 */
function useFeedbackContext(): FeedbackContextValue {
  const context = useContext(FeedbackContext)
  if (!context) {
    throw new Error('useFeedbackContext must be used within a FeedbackProvider')
  }
  return context
}

/**
 * Hook for toast notifications.
 *
 * @example
 * const { showToast, dismissToast } = useToast();
 *
 * // Show success toast
 * showToast({ message: 'Saved!', type: 'success' });
 *
 * // Show error toast with action
 * showToast({
 *   message: 'Failed to save',
 *   type: 'error',
 *   action: { label: 'Retry', onClick: handleRetry }
 * });
 */
export function useToast() {
  const { toasts, showToast, dismissToast, toastPosition, setToastPosition } = useFeedbackContext()
  return { toasts, showToast, dismissToast, toastPosition, setToastPosition }
}

/**
 * Hook for global overlay.
 *
 * @example
 * const { showOverlay, hideOverlay } = useOverlay();
 *
 * // Show during AI processing
 * showOverlay('Generating configuration...');
 *
 * // Hide when done
 * hideOverlay();
 */
export function useOverlay() {
  const { overlay, showOverlay, hideOverlay } = useFeedbackContext()
  return { overlay, showOverlay, hideOverlay }
}

/**
 * Hook for status banners.
 *
 * @example
 * const { showBanner, dismissBanner } = useBanner();
 *
 * // Show connectivity warning
 * const id = showBanner('Slow connection detected', 'warning');
 *
 * // Dismiss later
 * dismissBanner(id);
 */
export function useBanner() {
  const { banners, showBanner, dismissBanner } = useFeedbackContext()
  return { banners, showBanner, dismissBanner }
}

/**
 * Hook for modal overlays.
 *
 * @example
 * const { showModal, closeModal } = useModal();
 *
 * // Show confirmation modal
 * showModal({
 *   title: 'Confirm Reset',
 *   content: 'Are you sure you want to reset?',
 *   onConfirm: handleReset,
 * });
 */
export function useModal() {
  const { modals, showModal, closeModal, closeAllModals } = useFeedbackContext()
  return { modals, showModal, closeModal, closeAllModals }
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook for reduced motion preference.
 *
 * @returns Whether user prefers reduced motion
 */
export function useReducedMotion(): boolean {
  // Initialize with the current preference (SSR-safe with false default)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    query.addEventListener('change', handler)
    return () => query.removeEventListener('change', handler)
  }, [])

  return prefersReducedMotion
}

/**
 * Hook for focus trap within a container.
 *
 * @param containerRef - Ref to the container element
 * @param isActive - Whether focus trap is active
 */
export function useFocusTrap(
  containerRef: React.RefObject<HTMLElement | null>,
  isActive: boolean
): void {
  useEffect(() => {
    if (!isActive || !containerRef.current) return

    const container = containerRef.current
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    // Focus first element
    firstElement?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault()
          lastElement?.focus()
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault()
          firstElement?.focus()
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown)
    return () => container.removeEventListener('keydown', handleKeyDown)
  }, [containerRef, isActive])
}
