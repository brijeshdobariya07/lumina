/**
 * UX Utility Functions
 *
 * Helper functions for focus management, keyboard navigation,
 * and interaction polish.
 *
 * @module lib/utils/ux
 *
 * @remarks
 * Module 5.4 - UX Polish & Interaction Refinements
 *
 * Features:
 * - Focus management utilities
 * - Keyboard shortcut helpers
 * - Interaction timing constants
 * - Accessibility helpers
 */

// ============================================================================
// Animation Timing Constants
// ============================================================================

/**
 * Standard animation durations in milliseconds.
 * Following the 150-250ms guideline for micro-interactions.
 */
export const ANIMATION_DURATION = {
  /** Fast transitions (hover, color changes) */
  fast: 100,
  /** Standard transitions (most interactions) */
  normal: 200,
  /** Slow transitions (panel slides, modals) */
  slow: 250,
  /** Exit animations (slightly faster than enter) */
  exit: 150,
} as const

/**
 * Standard easing functions.
 */
export const EASING = {
  /** Standard ease-out for enter animations */
  out: 'cubic-bezier(0, 0, 0.2, 1)',
  /** Standard ease-in for exit animations */
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  /** Ease-in-out for continuous animations */
  inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
} as const

/**
 * Feedback timing thresholds.
 */
export const FEEDBACK_TIMING = {
  /** Maximum delay before showing feedback (100ms) */
  maxResponseDelay: 100,
  /** Minimum time to show feedback */
  minDisplayTime: 300,
  /** Default toast duration */
  toastDuration: 5000,
  /** Debounce delay for input */
  inputDebounce: 150,
} as const

// ============================================================================
// Focus Management
// ============================================================================

/**
 * Selector for focusable elements.
 */
export const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/**
 * Get all focusable elements within a container.
 *
 * @param container - The container element
 * @returns Array of focusable elements
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
}

/**
 * Get first focusable element in a container.
 *
 * @param container - The container element
 * @returns First focusable element or null
 */
export function getFirstFocusable(container: HTMLElement): HTMLElement | null {
  return container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
}

/**
 * Get last focusable element in a container.
 *
 * @param container - The container element
 * @returns Last focusable element or null
 */
export function getLastFocusable(container: HTMLElement): HTMLElement | null {
  const elements = getFocusableElements(container)
  return elements[elements.length - 1] ?? null
}

/**
 * Store the currently focused element for later restoration.
 *
 * @returns Function to restore focus
 */
export function saveFocus(): () => void {
  const previouslyFocused = document.activeElement as HTMLElement | null
  return () => {
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      // Use setTimeout to ensure focus is restored after any pending updates
      setTimeout(() => {
        previouslyFocused.focus()
      }, 0)
    }
  }
}

/**
 * Move focus to an element with announcement.
 *
 * @param element - Element to focus
 * @param options - Focus options
 */
export function focusElement(
  element: HTMLElement | null,
  options: { preventScroll?: boolean } = {}
): void {
  if (element && typeof element.focus === 'function') {
    element.focus(options)
  }
}

/**
 * Trap focus within a container.
 *
 * @param container - The container element
 * @param event - Keyboard event
 * @returns Whether the event was handled
 */
export function handleFocusTrap(container: HTMLElement, event: KeyboardEvent): boolean {
  if (event.key !== 'Tab') return false

  const focusables = getFocusableElements(container)
  if (focusables.length === 0) return false

  const firstElement = focusables[0]
  const lastElement = focusables[focusables.length - 1]

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault()
    lastElement?.focus()
    return true
  }

  if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault()
    firstElement?.focus()
    return true
  }

  return false
}

// ============================================================================
// Keyboard Shortcuts
// ============================================================================

/**
 * Keyboard shortcut definition.
 */
export interface KeyboardShortcut {
  /** Key code (e.g., 'KeyZ', 'KeyS') */
  key: string
  /** Requires Ctrl/Cmd */
  ctrl?: boolean
  /** Requires Shift */
  shift?: boolean
  /** Requires Alt */
  alt?: boolean
  /** Handler function */
  handler: () => void
  /** Description for help text */
  description?: string
}

/**
 * Check if a keyboard event matches a shortcut.
 *
 * @param event - Keyboard event
 * @param shortcut - Shortcut definition
 * @returns Whether the event matches
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: KeyboardShortcut): boolean {
  const ctrlKey = event.ctrlKey || event.metaKey
  const ctrlMatch = shortcut.ctrl ? ctrlKey : !ctrlKey
  const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey
  const altMatch = shortcut.alt ? event.altKey : !event.altKey
  const keyMatch = event.code === shortcut.key

  return ctrlMatch && shiftMatch && altMatch && keyMatch
}

/**
 * Create a keyboard shortcut handler.
 *
 * @param shortcuts - Array of shortcut definitions
 * @returns Event handler function
 */
export function createShortcutHandler(
  shortcuts: KeyboardShortcut[]
): (event: KeyboardEvent) => void {
  return (event: KeyboardEvent) => {
    // Don't handle shortcuts when typing in inputs
    const target = event.target as HTMLElement
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    ) {
      return
    }

    for (const shortcut of shortcuts) {
      if (matchesShortcut(event, shortcut)) {
        event.preventDefault()
        shortcut.handler()
        break
      }
    }
  }
}

/**
 * Common keyboard shortcuts for the configurator.
 */
export const COMMON_SHORTCUTS = {
  undo: { key: 'KeyZ', ctrl: true },
  redo: { key: 'KeyZ', ctrl: true, shift: true },
  redoAlt: { key: 'KeyY', ctrl: true },
  save: { key: 'KeyS', ctrl: true },
  escape: { key: 'Escape' },
  help: { key: 'Slash', shift: true }, // ?
} as const

// ============================================================================
// Interaction Helpers
// ============================================================================

/**
 * Delay execution for smooth transitions.
 *
 * @param ms - Milliseconds to delay
 * @returns Promise that resolves after delay
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Run a callback after animations complete.
 *
 * @param element - Element with animations
 * @param callback - Callback to run
 */
export function afterAnimation(element: HTMLElement, callback: () => void): void {
  const animations = element.getAnimations()
  if (animations.length === 0) {
    callback()
    return
  }

  Promise.all(animations.map((a) => a.finished)).then(callback).catch(() => {
    // Animation was cancelled, still run callback
    callback()
  })
}

/**
 * Check if user prefers reduced motion.
 *
 * @returns Whether reduced motion is preferred
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Get animation duration based on reduced motion preference.
 *
 * @param duration - Standard duration in ms
 * @returns Adjusted duration (0 if reduced motion)
 */
export function getAnimationDuration(duration: number): number {
  return prefersReducedMotion() ? 0 : duration
}

// ============================================================================
// Scroll Utilities
// ============================================================================

/**
 * Check if an element is in the viewport.
 *
 * @param element - Element to check
 * @param threshold - Percentage visible (0-1)
 * @returns Whether element is visible
 */
export function isInViewport(element: HTMLElement, threshold = 0): boolean {
  const rect = element.getBoundingClientRect()
  const windowHeight = window.innerHeight || document.documentElement.clientHeight
  const windowWidth = window.innerWidth || document.documentElement.clientWidth

  const vertInView = rect.top <= windowHeight * (1 - threshold) && rect.bottom >= windowHeight * threshold
  const horInView = rect.left <= windowWidth * (1 - threshold) && rect.right >= windowWidth * threshold

  return vertInView && horInView
}

/**
 * Smoothly scroll an element into view.
 *
 * @param element - Element to scroll to
 * @param options - Scroll options
 */
export function scrollIntoViewSmooth(
  element: HTMLElement,
  options: { block?: ScrollLogicalPosition; inline?: ScrollLogicalPosition } = {}
): void {
  const { block = 'nearest', inline = 'nearest' } = options

  element.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block,
    inline,
  })
}

// ============================================================================
// Accessibility Helpers
// ============================================================================

/**
 * Generate a unique ID for accessibility.
 *
 * @param prefix - ID prefix
 * @returns Unique ID string
 */
export function generateId(prefix = 'ux'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Announce a message to screen readers.
 *
 * @param message - Message to announce
 * @param priority - Announcement priority
 */
export function announce(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
  const announcement = document.createElement('div')
  announcement.setAttribute('role', 'status')
  announcement.setAttribute('aria-live', priority)
  announcement.setAttribute('aria-atomic', 'true')
  announcement.className = 'sr-only'
  announcement.textContent = message

  document.body.appendChild(announcement)

  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(announcement)
  }, 1000)
}

/**
 * Screen reader only styles (use with className).
 */
export const SR_ONLY_STYLES = {
  position: 'absolute' as const,
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap' as const,
  border: '0',
}
