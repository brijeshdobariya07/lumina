/**
 * Modal Overlay Components
 *
 * Accessible modal dialogs for confirmations and critical actions.
 * Includes focus trapping, keyboard navigation, and ARIA support.
 *
 * @module components/ui/Modal
 *
 * @remarks
 * Features:
 * - Focus trap within modal
 * - Keyboard navigation (Tab, Escape)
 * - ARIA dialog role
 * - Backdrop click dismissal (configurable)
 * - Stacked modals support
 * - Respects reduced motion
 *
 * @example
 * // Context-connected modals
 * <FeedbackProvider>
 *   <App />
 *   <ModalContainer />
 * </FeedbackProvider>
 *
 * // Show modal
 * const { showModal } = useModal();
 * showModal({
 *   title: 'Confirm Action',
 *   content: 'Are you sure?',
 *   onConfirm: handleConfirm,
 * });
 */

'use client'

import type React from 'react'
import { memo, useRef, useEffect, useCallback, useState } from 'react'
import { createPortal } from 'react-dom'
import { useModal, useReducedMotion, useFocusTrap, type ModalConfig } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * Modal container props.
 */
interface ModalContainerProps {
  /** Custom class names */
  className?: string
}

/**
 * Individual modal props.
 */
interface ModalItemProps {
  /** Modal configuration */
  modal: ModalConfig
  /** Close handler */
  onClose: (id: string) => void
  /** Whether this is the topmost modal */
  isTopmost: boolean
}

/**
 * Standalone modal props.
 */
interface StandaloneModalProps {
  /** Whether modal is open */
  open: boolean
  /** Modal title */
  title: string
  /** Modal content */
  children: React.ReactNode
  /** Close handler */
  onClose: () => void
  /** Confirm handler */
  onConfirm: (() => void) | undefined
  /** Confirm button label */
  confirmLabel?: string
  /** Cancel button label */
  cancelLabel?: string
  /** Whether dismissible via backdrop */
  dismissible?: boolean
  /** Confirm button variant */
  confirmVariant?: 'primary' | 'danger'
  /** Custom class names */
  className?: string
}

// ============================================================================
// Standalone Modal
// ============================================================================

/**
 * Standalone modal dialog.
 *
 * Use for direct control over modal visibility.
 *
 * @param props - Component props
 * @returns Rendered modal
 *
 * @example
 * <Modal
 *   open={isOpen}
 *   title="Confirm Delete"
 *   onClose={() => setIsOpen(false)}
 *   onConfirm={handleDelete}
 *   confirmLabel="Delete"
 *   confirmVariant="danger"
 * >
 *   <p>Are you sure you want to delete this item?</p>
 * </Modal>
 */
function StandaloneModalComponent({
  open,
  title,
  children,
  onClose,
  onConfirm,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  dismissible = true,
  confirmVariant = 'primary',
  className = '',
}: StandaloneModalProps): React.JSX.Element | null {
  const modalRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const prefersReducedMotion = useReducedMotion()
  const [isExiting, setIsExiting] = useState(false)

  // Focus trap
  useFocusTrap(modalRef, open && !isExiting)

  // Store previous focus when opening
  useEffect(() => {
    if (open && !isExiting) {
      previousFocusRef.current = document.activeElement as HTMLElement
    }
  }, [open, isExiting])

  // Lock body scroll
  useEffect(() => {
    if (!open) return undefined
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [open])

  // Handle close with animation and focus restoration
  const handleClose = useCallback(() => {
    if (prefersReducedMotion) {
      // Restore focus before closing
      if (previousFocusRef.current?.focus) {
        previousFocusRef.current.focus()
      }
      onClose()
      return
    }

    setIsExiting(true)
    setTimeout(() => {
      setIsExiting(false)
      // Restore focus after animation
      if (previousFocusRef.current?.focus) {
        previousFocusRef.current.focus()
      }
      onClose()
    }, 150)
  }, [onClose, prefersReducedMotion])

  // Handle escape key
  useEffect(() => {
    if (!open || isExiting) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, isExiting, handleClose])

  // Handle backdrop click
  const handleBackdropClick = useCallback(() => {
    if (dismissible) {
      handleClose()
    }
  }, [dismissible, handleClose])

  // Handle confirm
  const handleConfirm = useCallback(() => {
    onConfirm?.()
    handleClose()
  }, [onConfirm, handleClose])

  if (!open || typeof document === 'undefined') {
    return null
  }

  const confirmButtonClass =
    confirmVariant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500'
      : 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500'

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className={`
        fixed inset-0 z-50
        flex items-center justify-center
        p-4
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Backdrop */}
      <div
        className={`
          absolute inset-0
          bg-black/50 backdrop-blur-sm
          ${prefersReducedMotion ? '' : isExiting ? 'animate-fade-out' : 'animate-fade-in'}
        `.trim().replace(/\s+/g, ' ')}
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={modalRef}
        className={`
          relative z-10
          w-full max-w-md
          bg-white dark:bg-gray-800
          rounded-xl shadow-2xl
          ${prefersReducedMotion ? '' : isExiting ? 'animate-scale-out' : 'animate-scale-in'}
        `.trim().replace(/\s+/g, ' ')}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h2
            id="modal-title"
            className="text-lg font-semibold text-gray-900 dark:text-gray-100"
          >
            {title}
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
            aria-label="Close modal"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 text-gray-700 dark:text-gray-300">
          {children}
        </div>

        {/* Footer */}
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
            {cancelLabel}
          </button>
          {onConfirm && (
            <button
              type="button"
              onClick={handleConfirm}
              className={`
                px-4 py-2
                text-sm font-medium text-white
                ${confirmButtonClass}
                active:brightness-90
                rounded-lg
                focus:outline-none focus:ring-2 focus:ring-offset-2
                transition-all duration-100
                active:scale-[0.98]
              `.trim().replace(/\s+/g, ' ')}
            >
              {confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}

export const Modal = memo(StandaloneModalComponent)
Modal.displayName = 'Modal'

// ============================================================================
// Modal Item
// ============================================================================

/**
 * Individual modal from context.
 */
function ModalItemComponent({
  modal,
  onClose,
  isTopmost,
}: ModalItemProps): React.JSX.Element {
  const handleClose = useCallback(() => {
    modal.onCancel?.()
    onClose(modal.id)
  }, [modal, onClose])

  const handleConfirm = useCallback(() => {
    modal.onConfirm?.()
    onClose(modal.id)
  }, [modal, onClose])

  // Only the topmost modal should be interactive
  if (!isTopmost) {
    return <></>
  }

  return (
    <Modal
      open={true}
      title={modal.title}
      onClose={handleClose}
      onConfirm={modal.onConfirm ? handleConfirm : undefined}
      confirmLabel={modal.confirmLabel ?? 'Confirm'}
      cancelLabel={modal.cancelLabel ?? 'Cancel'}
      dismissible={modal.dismissible ?? true}
    >
      {modal.content}
    </Modal>
  )
}

const ModalItem = memo(ModalItemComponent)
ModalItem.displayName = 'ModalItem'

// ============================================================================
// Modal Container
// ============================================================================

/**
 * Container for context-connected modals.
 *
 * Renders all active modals from FeedbackProvider.
 * Only the topmost modal is interactive.
 *
 * @param props - Component props
 * @returns Rendered modal container
 *
 * @example
 * <FeedbackProvider>
 *   <App />
 *   <ModalContainer />
 * </FeedbackProvider>
 */
function ModalContainerComponent({
  className = '',
}: ModalContainerProps): React.JSX.Element | null {
  const { modals, closeModal } = useModal()

  if (modals.length === 0) {
    return null
  }

  return (
    <div className={className}>
      {modals.map((modal, index) => (
        <ModalItem
          key={modal.id}
          modal={modal}
          onClose={closeModal}
          isTopmost={index === modals.length - 1}
        />
      ))}
    </div>
  )
}

export const ModalContainer = memo(ModalContainerComponent)
ModalContainer.displayName = 'ModalContainer'

// ============================================================================
// Confirmation Modal Helper
// ============================================================================

/**
 * Confirmation modal props.
 */
interface ConfirmModalProps {
  /** Whether modal is open */
  open: boolean
  /** Modal title */
  title: string
  /** Confirmation message */
  message: string
  /** Confirm handler */
  onConfirm: () => void
  /** Cancel/close handler */
  onCancel: () => void
  /** Confirm button label */
  confirmLabel?: string
  /** Cancel button label */
  cancelLabel?: string
  /** Whether action is destructive */
  destructive?: boolean
}

/**
 * Simple confirmation modal.
 *
 * @param props - Component props
 * @returns Rendered confirmation modal
 *
 * @example
 * <ConfirmModal
 *   open={showConfirm}
 *   title="Delete Item?"
 *   message="This action cannot be undone."
 *   onConfirm={handleDelete}
 *   onCancel={() => setShowConfirm(false)}
 *   destructive
 * />
 */
function ConfirmModalComponent({
  open,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
}: ConfirmModalProps): React.JSX.Element {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      onConfirm={onConfirm}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      confirmVariant={destructive ? 'danger' : 'primary'}
    >
      <p className="text-sm">{message}</p>
    </Modal>
  )
}

export const ConfirmModal = memo(ConfirmModalComponent)
ConfirmModal.displayName = 'ConfirmModal'

export default Modal
