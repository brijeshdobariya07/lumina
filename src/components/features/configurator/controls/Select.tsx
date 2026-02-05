/**
 * Select Control Component
 *
 * Dropdown selector for enumerated options.
 * Used for material and variant selection.
 *
 * @module components/features/configurator/controls/Select
 *
 * @remarks
 * Features:
 * - Native select for best accessibility
 * - Custom styling with consistent appearance
 * - Support for disabled options
 * - Keyboard navigation
 * - ARIA labels
 *
 * @example
 * <Select
 *   label="Material"
 *   value="metal"
 *   onChange={handleChange}
 *   options={[
 *     { value: 'plastic', label: 'Plastic' },
 *     { value: 'metal', label: 'Metal' },
 *   ]}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useId, memo } from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * Select option item.
 */
export interface SelectOption {
  /** Option value */
  value: string
  /** Display label */
  label: string
  /** Whether option is disabled */
  disabled?: boolean
  /** Optional description */
  description?: string
}

/**
 * Select component props.
 */
interface SelectProps {
  /** Display label */
  label: string
  /** Current selected value */
  value: string
  /** Change handler */
  onChange: (value: string) => void
  /** Available options */
  options: SelectOption[]
  /** Whether select is disabled */
  disabled?: boolean
  /** Placeholder text */
  placeholder?: string
  /** Additional description */
  description?: string
  /** Custom class names */
  className?: string
}

// ============================================================================
// Component
// ============================================================================

/**
 * Dropdown select with accessible native implementation.
 *
 * @param props - Component props
 * @returns Rendered select component
 */
function SelectComponent({
  label,
  value,
  onChange,
  options,
  disabled = false,
  placeholder,
  description,
  className = '',
}: SelectProps): React.JSX.Element {
  const id = useId()
  const descriptionId = description ? `${id}-description` : undefined

  // Handle change
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      onChange(e.target.value)
    },
    [onChange]
  )

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label */}
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        {label}
      </label>

      {/* Description */}
      {description && (
        <p
          id={descriptionId}
          className="text-xs text-gray-500 dark:text-gray-400"
        >
          {description}
        </p>
      )}

      {/* Select wrapper */}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={handleChange}
          disabled={disabled}
          aria-describedby={descriptionId}
          className={`
            w-full px-3 py-2.5 pr-10
            text-sm
            bg-gray-100 dark:bg-gray-800
            text-gray-900 dark:text-gray-100
            border border-gray-200 dark:border-gray-700
            rounded-lg
            appearance-none cursor-pointer
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            disabled:cursor-not-allowed disabled:opacity-50
            transition-colors
          `.trim().replace(/\s+/g, ' ')}
        >
          {/* Placeholder option */}
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}

          {/* Options */}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>

        {/* Custom dropdown arrow */}
        <div
          className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none"
          aria-hidden="true"
        >
          <svg
            className="w-4 h-4 text-gray-500 dark:text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>
    </div>
  )
}

/**
 * Memoized Select to prevent unnecessary re-renders.
 */
export const Select = memo(SelectComponent)

Select.displayName = 'Select'

export default Select
