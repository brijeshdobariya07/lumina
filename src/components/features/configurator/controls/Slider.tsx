/**
 * Slider Control Component
 *
 * Range slider for numeric values with visual feedback.
 * Used for roughness and metalness controls.
 *
 * @module components/features/configurator/controls/Slider
 *
 * @remarks
 * Features:
 * - Smooth visual track with filled portion
 * - Value display with optional formatting
 * - Keyboard navigation (arrow keys)
 * - ARIA labels for accessibility
 * - Debounced updates during dragging
 *
 * @example
 * <Slider
 *   label="Roughness"
 *   value={0.5}
 *   onChange={handleChange}
 *   min={0}
 *   max={1}
 *   step={0.01}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useId, memo } from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * Slider component props.
 */
interface SliderProps {
  /** Display label */
  label: string
  /** Current value */
  value: number
  /** Change handler */
  onChange: (value: number) => void
  /** Commit handler (called on mouse/touch up) */
  onCommit?: () => void
  /** Minimum value */
  min?: number
  /** Maximum value */
  max?: number
  /** Step increment */
  step?: number
  /** Whether slider is disabled */
  disabled?: boolean
  /** Format function for display value */
  formatValue?: (value: number) => string
  /** Additional description for accessibility */
  description?: string
  /** Custom class names */
  className?: string
}

// ============================================================================
// Default Formatters
// ============================================================================

/**
 * Default percentage formatter.
 */
function defaultFormat(value: number): string {
  return `${Math.round(value * 100)}%`
}

// ============================================================================
// Component
// ============================================================================

/**
 * Range slider with visual feedback and accessibility support.
 *
 * @param props - Component props
 * @returns Rendered slider component
 */
function SliderComponent({
  label,
  value,
  onChange,
  onCommit,
  min = 0,
  max = 1,
  step = 0.01,
  disabled = false,
  formatValue = defaultFormat,
  description,
  className = '',
}: SliderProps): React.JSX.Element {
  const id = useId()
  const descriptionId = description ? `${id}-description` : undefined

  // Calculate fill percentage for visual track
  const fillPercent = ((value - min) / (max - min)) * 100

  // Handle input change
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value)
      onChange(newValue)
    },
    [onChange]
  )

  // Handle mouse/touch up for commit
  const handlePointerUp = useCallback(() => {
    onCommit?.()
  }, [onCommit])

  // Handle keyboard navigation
  const handleKeyUp = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        onCommit?.()
      }
    },
    [onCommit]
  )

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label and value */}
      <div className="flex items-center justify-between">
        <label
          htmlFor={id}
          className="text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          {label}
        </label>
        <span
          className="text-sm font-mono text-gray-500 dark:text-gray-400"
          aria-live="polite"
        >
          {formatValue(value)}
        </span>
      </div>

      {/* Description */}
      {description && (
        <p
          id={descriptionId}
          className="text-xs text-gray-500 dark:text-gray-400"
        >
          {description}
        </p>
      )}

      {/* Slider track container */}
      <div className="relative h-6 flex items-center">
        {/* Background track */}
        <div className="absolute inset-x-0 h-2 bg-gray-200 dark:bg-gray-700 rounded-full" />

        {/* Filled track */}
        <div
          className="absolute left-0 h-2 bg-blue-500 dark:bg-blue-400 rounded-full transition-all duration-75"
          style={{ width: `${fillPercent}%` }}
          aria-hidden="true"
        />

        {/* Native range input (styled to be transparent) */}
        <input
          type="range"
          id={id}
          value={value}
          onChange={handleChange}
          onMouseUp={handlePointerUp}
          onTouchEnd={handlePointerUp}
          onKeyUp={handleKeyUp}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={formatValue(value)}
          aria-describedby={descriptionId}
          className={`
            relative z-10 w-full h-6
            appearance-none bg-transparent cursor-pointer
            disabled:cursor-not-allowed disabled:opacity-50
            [&::-webkit-slider-thumb]:appearance-none
            [&::-webkit-slider-thumb]:w-5
            [&::-webkit-slider-thumb]:h-5
            [&::-webkit-slider-thumb]:bg-white
            [&::-webkit-slider-thumb]:border-2
            [&::-webkit-slider-thumb]:border-blue-500
            [&::-webkit-slider-thumb]:rounded-full
            [&::-webkit-slider-thumb]:shadow-md
            [&::-webkit-slider-thumb]:transition-transform
            [&::-webkit-slider-thumb]:hover:scale-110
            [&::-webkit-slider-thumb]:focus:scale-110
            [&::-moz-range-thumb]:w-5
            [&::-moz-range-thumb]:h-5
            [&::-moz-range-thumb]:bg-white
            [&::-moz-range-thumb]:border-2
            [&::-moz-range-thumb]:border-blue-500
            [&::-moz-range-thumb]:rounded-full
            [&::-moz-range-thumb]:shadow-md
            focus:outline-none
            focus-visible:[&::-webkit-slider-thumb]:ring-2
            focus-visible:[&::-webkit-slider-thumb]:ring-blue-500
            focus-visible:[&::-webkit-slider-thumb]:ring-offset-2
          `.trim().replace(/\s+/g, ' ')}
        />
      </div>
    </div>
  )
}

/**
 * Memoized Slider to prevent unnecessary re-renders.
 */
export const Slider = memo(SliderComponent)

Slider.displayName = 'Slider'

export default Slider
