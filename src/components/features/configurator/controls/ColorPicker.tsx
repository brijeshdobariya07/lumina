/**
 * Color Picker Control Component
 *
 * Color input with hex value display and visual preview.
 * Validates and formats color values.
 *
 * @module components/features/configurator/controls/ColorPicker
 *
 * @remarks
 * Features:
 * - Native color input for visual selection
 * - Hex text input for precise values
 * - Color preview swatch
 * - Input validation (hex format)
 * - Debounced updates during picking
 *
 * @example
 * <ColorPicker
 *   label="Color"
 *   value="#3B82F6"
 *   onChange={handleChange}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useState, useId, memo } from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * ColorPicker component props.
 */
interface ColorPickerProps {
  /** Display label */
  label: string
  /** Current color value (hex) */
  value: string
  /** Change handler */
  onChange: (color: string) => void
  /** Whether picker is disabled */
  disabled?: boolean
  /** Custom class names */
  className?: string
}

// ============================================================================
// Validation
// ============================================================================

/** Hex color regex pattern */
const HEX_PATTERN = /^#[0-9A-Fa-f]{6}$/

/**
 * Validates a hex color string.
 */
function isValidHex(value: string): boolean {
  return HEX_PATTERN.test(value)
}

/**
 * Normalizes a hex color string.
 * Ensures uppercase and proper format.
 */
function normalizeHex(value: string): string {
  // Add # if missing
  let normalized = value
  if (!normalized.startsWith('#')) {
    normalized = '#' + normalized
  }
  // Uppercase
  return normalized.toUpperCase()
}

// ============================================================================
// Component
// ============================================================================

/**
 * Color picker with hex input and visual selection.
 *
 * Uses focus tracking to manage local editing state:
 * - When focused: shows local edits (may be invalid)
 * - When blurred: shows prop value (always valid)
 *
 * @param props - Component props
 * @returns Rendered color picker component
 */
function ColorPickerComponent({
  label,
  value,
  onChange,
  disabled = false,
  className = '',
}: ColorPickerProps): React.JSX.Element {
  const id = useId()
  const textInputId = `${id}-text`

  // Track focus and local editing state
  const [isFocused, setIsFocused] = useState(false)
  const [editValue, setEditValue] = useState('')
  const [isValid, setIsValid] = useState(true)

  // Determine displayed value: local edit when focused, prop value otherwise
  const displayValue = isFocused ? editValue : value

  // Handle native color input change
  const handleColorInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newColor = e.target.value.toUpperCase()
      onChange(newColor)
    },
    [onChange]
  )

  // Handle text input focus
  const handleFocus = useCallback(() => {
    setIsFocused(true)
    setEditValue(value)
    setIsValid(true)
  }, [value])

  // Handle text input change
  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value
      setEditValue(inputValue)

      // Validate and commit if valid
      const normalized = normalizeHex(inputValue)
      if (isValidHex(normalized)) {
        setIsValid(true)
        onChange(normalized)
      } else {
        setIsValid(false)
      }
    },
    [onChange]
  )

  // Handle text input blur
  const handleBlur = useCallback(() => {
    setIsFocused(false)
    setEditValue('')
    setIsValid(true)
  }, [])

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Label */}
      <label
        htmlFor={id}
        className="block text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        {label}
      </label>

      {/* Color input row */}
      <div className="flex items-center gap-3">
        {/* Native color picker */}
        <div className="relative">
          <input
            type="color"
            id={id}
            value={value}
            onChange={handleColorInputChange}
            disabled={disabled}
            aria-label={`${label} color picker`}
            className={`
              w-12 h-10
              rounded-lg border-2 border-gray-200 dark:border-gray-700
              cursor-pointer
              disabled:cursor-not-allowed disabled:opacity-50
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              [&::-webkit-color-swatch-wrapper]:p-0
              [&::-webkit-color-swatch]:rounded-md
              [&::-webkit-color-swatch]:border-none
              [&::-moz-color-swatch]:rounded-md
              [&::-moz-color-swatch]:border-none
            `.trim().replace(/\s+/g, ' ')}
          />
        </div>

        {/* Hex text input */}
        <div className="flex-1">
          <div className="relative">
            <input
              type="text"
              id={textInputId}
              value={displayValue}
              onChange={handleTextChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              disabled={disabled}
              placeholder="#000000"
              maxLength={7}
              aria-label={`${label} hex value`}
              aria-invalid={!isValid}
              className={`
                w-full px-3 py-2
                text-sm font-mono uppercase
                bg-gray-100 dark:bg-gray-800
                text-gray-900 dark:text-gray-100
                border rounded-lg
                ${
                  isValid
                    ? 'border-gray-200 dark:border-gray-700'
                    : 'border-red-500 dark:border-red-400'
                }
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:cursor-not-allowed disabled:opacity-50
                transition-colors
              `.trim().replace(/\s+/g, ' ')}
            />
            {!isValid && (
              <span
                className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500 text-xs"
                role="alert"
              >
                Invalid
              </span>
            )}
          </div>
        </div>

        {/* Preview swatch */}
        <div
          className="w-10 h-10 rounded-lg border-2 border-gray-200 dark:border-gray-700 shadow-inner"
          style={{ backgroundColor: isValid ? value : '#CCCCCC' }}
          aria-hidden="true"
          title={`Preview: ${value}`}
        />
      </div>

      {/* Validation hint */}
      {!isValid && (
        <p className="text-xs text-red-500 dark:text-red-400" role="alert">
          Please enter a valid hex color (e.g., #FF5733)
        </p>
      )}
    </div>
  )
}

/**
 * Memoized ColorPicker to prevent unnecessary re-renders.
 */
export const ColorPicker = memo(ColorPickerComponent)

ColorPicker.displayName = 'ColorPicker'

export default ColorPicker
