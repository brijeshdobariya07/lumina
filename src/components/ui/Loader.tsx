/**
 * Loader Components
 *
 * Inline and contextual loading indicators.
 * Provides various loader styles for different contexts.
 *
 * @module components/ui/Loader
 *
 * @remarks
 * Loader Types:
 * - Spinner: Circular spinning indicator
 * - Dots: Animated bouncing dots
 * - Pulse: Pulsing placeholder
 * - Bar: Indeterminate progress bar
 *
 * @example
 * // Simple spinner
 * <Spinner size="md" />
 *
 * // Dots loader with label
 * <DotsLoader label="Loading..." />
 *
 * // Progress bar
 * <ProgressBar progress={75} />
 */

'use client'

import type React from 'react'
import { memo } from 'react'
import { useReducedMotion } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * Loader size options.
 */
export type LoaderSize = 'sm' | 'md' | 'lg'

/**
 * Common loader props.
 */
interface LoaderProps {
  /** Loader size */
  size?: LoaderSize
  /** Custom class names */
  className?: string
  /** Accessible label */
  label?: string
}

// ============================================================================
// Size Mappings
// ============================================================================

const SPINNER_SIZES: Record<LoaderSize, string> = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-8 h-8',
}

const DOT_SIZES: Record<LoaderSize, string> = {
  sm: 'w-1.5 h-1.5',
  md: 'w-2 h-2',
  lg: 'w-3 h-3',
}

// ============================================================================
// Spinner
// ============================================================================

/**
 * Circular spinning loader.
 *
 * @param props - Component props
 * @returns Rendered spinner
 *
 * @example
 * <Spinner size="md" />
 */
function SpinnerComponent({
  size = 'md',
  className = '',
  label = 'Loading',
}: LoaderProps): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-flex items-center justify-center ${className}`}
    >
      <svg
        className={`
          ${SPINNER_SIZES[size]}
          text-current
          ${prefersReducedMotion ? 'opacity-75' : 'animate-spin'}
        `.trim().replace(/\s+/g, ' ')}
        fill="none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  )
}

export const Spinner = memo(SpinnerComponent)
Spinner.displayName = 'Spinner'

// ============================================================================
// Dots Loader
// ============================================================================

/**
 * Animated bouncing dots loader.
 *
 * @param props - Component props
 * @returns Rendered dots loader
 *
 * @example
 * <DotsLoader label="Processing..." />
 */
function DotsLoaderComponent({
  size = 'md',
  className = '',
  label = 'Loading',
}: LoaderProps): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      role="status"
      aria-label={label}
      className={`inline-flex items-center gap-1 ${className}`}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`
            ${DOT_SIZES[size]}
            bg-current rounded-full
            ${prefersReducedMotion ? 'opacity-75' : 'animate-bounce'}
          `.trim().replace(/\s+/g, ' ')}
          style={
            prefersReducedMotion
              ? undefined
              : { animationDelay: `${i * 0.15}s` }
          }
          aria-hidden="true"
        />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  )
}

export const DotsLoader = memo(DotsLoaderComponent)
DotsLoader.displayName = 'DotsLoader'

// ============================================================================
// Pulse Loader
// ============================================================================

/**
 * Pulsing placeholder loader for content.
 *
 * @param props - Component props
 * @returns Rendered pulse loader
 *
 * @example
 * <PulseLoader className="h-4 w-32" />
 */
function PulseLoaderComponent({
  className = '',
  label = 'Loading',
}: Omit<LoaderProps, 'size'>): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      role="status"
      aria-label={label}
      className={`
        bg-gray-200 dark:bg-gray-700 rounded
        ${prefersReducedMotion ? 'opacity-75' : 'animate-pulse'}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      <span className="sr-only">{label}</span>
    </div>
  )
}

export const PulseLoader = memo(PulseLoaderComponent)
PulseLoader.displayName = 'PulseLoader'

// ============================================================================
// Progress Bar
// ============================================================================

/**
 * Progress bar props.
 */
interface ProgressBarProps {
  /** Progress value (0-100) */
  progress?: number
  /** Whether indeterminate */
  indeterminate?: boolean
  /** Bar color */
  color?: 'blue' | 'green' | 'amber' | 'red'
  /** Custom class names */
  className?: string
  /** Accessible label */
  label?: string
}

const PROGRESS_COLORS = {
  blue: 'bg-blue-500',
  green: 'bg-green-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
} as const

/**
 * Progress bar with determinate or indeterminate state.
 *
 * @param props - Component props
 * @returns Rendered progress bar
 *
 * @example
 * // Determinate progress
 * <ProgressBar progress={75} />
 *
 * // Indeterminate progress
 * <ProgressBar indeterminate />
 */
function ProgressBarComponent({
  progress = 0,
  indeterminate = false,
  color = 'blue',
  className = '',
  label = 'Loading',
}: ProgressBarProps): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()
  const clampedProgress = Math.min(100, Math.max(0, progress))

  return (
    <div
      role="progressbar"
      aria-valuenow={indeterminate ? undefined : clampedProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={`
        h-1.5 w-full overflow-hidden rounded-full
        bg-gray-200 dark:bg-gray-700
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      <div
        className={`
          h-full rounded-full transition-all duration-300
          ${PROGRESS_COLORS[color]}
          ${indeterminate && !prefersReducedMotion ? 'animate-progress-indeterminate' : ''}
        `.trim().replace(/\s+/g, ' ')}
        style={
          indeterminate
            ? { width: '30%' }
            : { width: `${clampedProgress}%` }
        }
      />
    </div>
  )
}

export const ProgressBar = memo(ProgressBarComponent)
ProgressBar.displayName = 'ProgressBar'

// ============================================================================
// Skeleton Loader
// ============================================================================

/**
 * Skeleton loader for content placeholders.
 */
interface SkeletonProps {
  /** Width (e.g., "100%", "200px") */
  width?: string
  /** Height (e.g., "20px", "1rem") */
  height?: string
  /** Border radius */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full'
  /** Custom class names */
  className?: string
}

const SKELETON_RADIUS = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
} as const

/**
 * Skeleton placeholder for loading content.
 *
 * @param props - Component props
 * @returns Rendered skeleton
 *
 * @example
 * <Skeleton width="100%" height="1rem" />
 */
function SkeletonComponent({
  width = '100%',
  height = '1rem',
  rounded = 'md',
  className = '',
}: SkeletonProps): React.JSX.Element {
  const prefersReducedMotion = useReducedMotion()

  return (
    <div
      aria-hidden="true"
      className={`
        bg-gray-200 dark:bg-gray-700
        ${SKELETON_RADIUS[rounded]}
        ${prefersReducedMotion ? 'opacity-75' : 'animate-pulse'}
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      style={{ width, height }}
    />
  )
}

export const Skeleton = memo(SkeletonComponent)
Skeleton.displayName = 'Skeleton'

// ============================================================================
// Inline Loader
// ============================================================================

/**
 * Inline loader with optional text.
 */
interface InlineLoaderProps {
  /** Loading text */
  text?: string
  /** Loader size */
  size?: LoaderSize
  /** Custom class names */
  className?: string
}

/**
 * Inline loader with spinner and optional text.
 *
 * @param props - Component props
 * @returns Rendered inline loader
 *
 * @example
 * <InlineLoader text="Saving..." />
 */
function InlineLoaderComponent({
  text,
  size = 'sm',
  className = '',
}: InlineLoaderProps): React.JSX.Element {
  return (
    <div
      role="status"
      className={`inline-flex items-center gap-2 ${className}`}
    >
      <Spinner size={size} />
      {text && (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {text}
        </span>
      )}
    </div>
  )
}

export const InlineLoader = memo(InlineLoaderComponent)
InlineLoader.displayName = 'InlineLoader'

export default Spinner
