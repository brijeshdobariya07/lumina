/**
 * Toggle Control Component
 *
 * Boolean toggle switch for on/off options.
 * Used for product feature toggles.
 *
 * @module components/features/configurator/controls/Toggle
 *
 * @remarks
 * Features:
 * - Accessible switch with keyboard support
 * - Visual animation on state change
 * - Clear on/off visual indication
 * - ARIA switch role
 *
 * @example
 * <Toggle
 *   label="Enable Engraving"
 *   checked={true}
 *   onChange={handleChange}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useId, memo } from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * Toggle component props.
 */
interface ToggleProps {
  /** Display label */
  label: string
  /** Current checked state */
  checked: boolean
  /** Change handler */
  onChange: (checked: boolean) => void
  /** Whether toggle is disabled */
  disabled?: boolean
  /** Additional description */
  description?: string
  /** Custom class names */
  className?: string
}

// ============================================================================
// Component
// ============================================================================

/**
 * Toggle switch with accessible implementation.
 *
 * @param props - Component props
 * @returns Rendered toggle component
 */
function ToggleComponent({
  label,
  checked,
  onChange,
  disabled = false,
  description,
  className = '',
}: ToggleProps): React.JSX.Element {
  const id = useId()
  const descriptionId = description ? `${id}-description` : undefined

  // Handle toggle
  const handleClick = useCallback(() => {
    if (!disabled) {
      onChange(!checked)
    }
  }, [disabled, checked, onChange])

  // Handle keyboard activation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        onChange(!checked)
      }
    },
    [disabled, checked, onChange]
  )

  return (
    <div className={`flex items-start gap-3 ${className}`}>
      {/* Toggle switch */}
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-describedby={descriptionId}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        className={`
          relative inline-flex flex-shrink-0
          h-6 w-11
          rounded-full
          transition-colors duration-200 ease-in-out
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          disabled:cursor-not-allowed disabled:opacity-50
          ${checked ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}
        `.trim().replace(/\s+/g, ' ')}
      >
        <span className="sr-only">{label}</span>
        {/* Toggle knob */}
        <span
          aria-hidden="true"
          className={`
            pointer-events-none inline-block
            h-5 w-5 mt-0.5
            rounded-full bg-white shadow-md
            transform transition-transform duration-200 ease-in-out
            ${checked ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'}
          `.trim().replace(/\s+/g, ' ')}
        />
      </button>

      {/* Label and description */}
      <div className="flex-1 min-w-0">
        <label
          htmlFor={id}
          onClick={handleClick}
          className={`
            block text-sm font-medium cursor-pointer
            ${disabled ? 'text-gray-400 dark:text-gray-500 cursor-not-allowed' : 'text-gray-700 dark:text-gray-300'}
          `.trim().replace(/\s+/g, ' ')}
        >
          {label}
        </label>
        {description && (
          <p
            id={descriptionId}
            className="text-xs text-gray-500 dark:text-gray-400 mt-0.5"
          >
            {description}
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * Memoized Toggle to prevent unnecessary re-renders.
 */
export const Toggle = memo(ToggleComponent)

Toggle.displayName = 'Toggle'

export default Toggle
