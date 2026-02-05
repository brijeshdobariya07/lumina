/**
 * Status Banner Components
 *
 * Sticky banners for system-wide alerts and notifications.
 * Used for maintenance, connectivity issues, and important updates.
 *
 * @module components/ui/Banner
 *
 * @remarks
 * Features:
 * - Sticky positioning
 * - Non-intrusive design
 * - User-dismissible
 * - Multiple banner support
 * - Accessible
 *
 * @example
 * // In your layout
 * <FeedbackProvider>
 *   <BannerContainer />
 *   <App />
 * </FeedbackProvider>
 *
 * // Show banner
 * const { showBanner } = useBanner();
 * showBanner('Slow connection detected', 'warning');
 */

'use client'

import type React from 'react'
import { memo, useCallback } from 'react'
import { useBanner, useReducedMotion, type Banner } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * Banner container props.
 */
interface BannerContainerProps {
  /** Position of the container */
  position?: 'top' | 'bottom'
  /** Custom class names */
  className?: string
}

/**
 * Individual banner props.
 */
interface BannerItemProps {
  /** Banner data */
  banner: Banner
  /** Dismiss handler */
  onDismiss: (id: string) => void
}

/**
 * Standalone banner props.
 */
interface StandaloneBannerProps {
  /** Banner message */
  message: string
  /** Banner type */
  type?: 'info' | 'warning' | 'error'
  /** Whether visible */
  visible?: boolean
  /** Whether dismissible */
  dismissible?: boolean
  /** Dismiss handler */
  onDismiss?: () => void
  /** Optional action */
  action?: {
    label: string
    onClick: () => void
  }
  /** Custom class names */
  className?: string
}

// ============================================================================
// Styling
// ============================================================================

const BANNER_STYLES = {
  info: {
    bg: 'bg-blue-600',
    text: 'text-white',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  warning: {
    bg: 'bg-amber-500',
    text: 'text-white',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
  },
  error: {
    bg: 'bg-red-600',
    text: 'text-white',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
} as const

// ============================================================================
// Standalone Banner
// ============================================================================

/**
 * Standalone banner for direct usage.
 *
 * @param props - Component props
 * @returns Rendered banner
 *
 * @example
 * <StandaloneBanner
 *   message="Maintenance scheduled for 2am"
 *   type="info"
 *   dismissible
 *   onDismiss={() => setShowBanner(false)}
 * />
 */
function StandaloneBannerComponent({
  message,
  type = 'info',
  visible = true,
  dismissible = true,
  onDismiss,
  action,
  className = '',
}: StandaloneBannerProps): React.JSX.Element | null {
  const prefersReducedMotion = useReducedMotion()
  const styles = BANNER_STYLES[type]

  if (!visible) {
    return null
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`
        ${styles.bg} ${styles.text}
        ${prefersReducedMotion ? '' : 'animate-slide-down'}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Icon and message */}
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex-shrink-0" aria-hidden="true">
              {styles.icon}
            </span>
            <p className="text-sm font-medium truncate">
              {message}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {action && (
              <button
                type="button"
                onClick={action.onClick}
                className="
                  px-3 py-1 text-sm font-medium
                  bg-white/20 hover:bg-white/30
                  rounded-md
                  focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent
                  transition-colors
                "
              >
                {action.label}
              </button>
            )}

            {dismissible && (
              <button
                type="button"
                onClick={onDismiss}
                className="
                  p-1 rounded-md
                  hover:bg-white/20
                  focus:outline-none focus:ring-2 focus:ring-white
                  transition-colors
                "
                aria-label="Dismiss banner"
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
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export const StandaloneBanner = memo(StandaloneBannerComponent)
StandaloneBanner.displayName = 'StandaloneBanner'

// ============================================================================
// Banner Item
// ============================================================================

/**
 * Individual banner in the container.
 */
function BannerItemComponent({ banner, onDismiss }: BannerItemProps): React.JSX.Element {
  const handleDismiss = useCallback(() => {
    onDismiss(banner.id)
  }, [banner.id, onDismiss])

  return (
    <StandaloneBanner
      message={banner.message}
      type={banner.type}
      dismissible={banner.dismissible}
      onDismiss={handleDismiss}
    />
  )
}

const BannerItem = memo(BannerItemComponent)
BannerItem.displayName = 'BannerItem'

// ============================================================================
// Banner Container
// ============================================================================

/**
 * Container for context-connected banners.
 *
 * Renders all active banners from FeedbackProvider.
 *
 * @param props - Component props
 * @returns Rendered banner container
 *
 * @example
 * <FeedbackProvider>
 *   <BannerContainer position="top" />
 *   <App />
 * </FeedbackProvider>
 */
function BannerContainerComponent({
  position = 'top',
  className = '',
}: BannerContainerProps): React.JSX.Element | null {
  const { banners, dismissBanner } = useBanner()

  if (banners.length === 0) {
    return null
  }

  return (
    <div
      className={`
        ${position === 'top' ? 'sticky top-0' : 'sticky bottom-0'}
        z-40
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {banners.map((banner) => (
        <BannerItem
          key={banner.id}
          banner={banner}
          onDismiss={dismissBanner}
        />
      ))}
    </div>
  )
}

export const BannerContainer = memo(BannerContainerComponent)
BannerContainer.displayName = 'BannerContainer'

// ============================================================================
// Connectivity Banner
// ============================================================================

/**
 * Specialized banner for connectivity status.
 */
interface ConnectivityBannerProps {
  /** Whether offline */
  offline?: boolean
  /** Whether slow connection */
  slow?: boolean
  /** Custom class names */
  className?: string
}

/**
 * Connectivity status banner.
 *
 * Shows when the user is offline or has a slow connection.
 *
 * @param props - Component props
 * @returns Rendered connectivity banner
 *
 * @example
 * <ConnectivityBanner offline={!navigator.onLine} />
 */
function ConnectivityBannerComponent({
  offline = false,
  slow = false,
  className = '',
}: ConnectivityBannerProps): React.JSX.Element | null {
  if (!offline && !slow) {
    return null
  }

  const message = offline
    ? 'You are currently offline. Some features may be unavailable.'
    : 'Slow connection detected. Performance may be affected.'

  const type = offline ? 'error' : 'warning'

  return (
    <StandaloneBanner
      message={message}
      type={type}
      dismissible={false}
      className={className}
    />
  )
}

export const ConnectivityBanner = memo(ConnectivityBannerComponent)
ConnectivityBanner.displayName = 'ConnectivityBanner'

export default BannerContainer
