/**
 * Chat Input Component
 *
 * Text input for sending messages to the AI.
 * Handles multiline input, keyboard shortcuts, and validation.
 *
 * @module components/features/ai-chat/ChatInput
 *
 * @remarks
 * Features:
 * - Enter to send, Shift+Enter for newline
 * - Multiline textarea with auto-resize
 * - Character limit with counter
 * - Disabled state during processing
 * - Cancel button during streaming
 * - Accessibility support
 *
 * @example
 * <ChatInput
 *   value={inputValue}
 *   onChange={setInputValue}
 *   onSend={handleSend}
 *   isDisabled={isProcessing}
 * />
 */

'use client'

import type React from 'react'
import { useCallback, useRef, useEffect, type KeyboardEvent, type ChangeEvent } from 'react'

// ============================================================================
// Types
// ============================================================================

/**
 * ChatInput component props.
 */
interface ChatInputProps {
  /** Current input value (controlled) */
  value: string
  /** Value change handler */
  onChange: (value: string) => void
  /** Send message handler */
  onSend: (message: string) => void
  /** Cancel streaming handler */
  onCancel: (() => void) | undefined
  /** Whether input is disabled */
  isDisabled?: boolean
  /** Whether AI is currently streaming */
  isStreaming?: boolean
  /** Maximum character length */
  maxLength?: number
  /** Placeholder text */
  placeholder?: string
  /** Custom class names */
  className?: string
}

// ============================================================================
// Constants
// ============================================================================

/** Default maximum message length */
const DEFAULT_MAX_LENGTH = 1000

/** Minimum textarea height in pixels */
const MIN_HEIGHT = 44

/** Maximum textarea height in pixels */
const MAX_HEIGHT = 200

// ============================================================================
// Main Component
// ============================================================================

/**
 * Chat message input with multiline support.
 *
 * Provides a text input for composing messages with keyboard shortcuts,
 * auto-resize, character limit, and accessibility features.
 *
 * @param props - Component props
 * @returns Rendered input component
 *
 * @remarks
 * Keyboard shortcuts:
 * - Enter: Send message (if not empty)
 * - Shift+Enter: Insert newline
 * - Escape: Cancel streaming (if active)
 */
export function ChatInput({
  value,
  onChange,
  onSend,
  onCancel,
  isDisabled = false,
  isStreaming = false,
  maxLength = DEFAULT_MAX_LENGTH,
  placeholder = 'Describe your configuration...',
  className = '',
}: ChatInputProps): React.JSX.Element {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    // Reset height to calculate new scroll height
    textarea.style.height = `${MIN_HEIGHT}px`

    // Set new height bounded by min/max
    const newHeight = Math.min(Math.max(textarea.scrollHeight, MIN_HEIGHT), MAX_HEIGHT)
    textarea.style.height = `${newHeight}px`
  }, [value])

  // Handle text change
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLTextAreaElement>) => {
      const newValue = e.target.value

      // Enforce max length
      if (newValue.length <= maxLength) {
        onChange(newValue)
      }
    },
    [onChange, maxLength]
  )

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      // Escape to cancel
      if (e.key === 'Escape' && isStreaming && onCancel) {
        e.preventDefault()
        onCancel()
        return
      }

      // Enter to send (without Shift)
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()

        const trimmedValue = value.trim()
        if (trimmedValue && !isDisabled) {
          onSend(trimmedValue)
        }
      }
      // Shift+Enter allows default behavior (newline)
    },
    [value, isDisabled, isStreaming, onSend, onCancel]
  )

  // Handle send button click
  const handleSendClick = useCallback(() => {
    const trimmedValue = value.trim()
    if (trimmedValue && !isDisabled) {
      onSend(trimmedValue)
    }
  }, [value, isDisabled, onSend])

  // Handle cancel button click
  const handleCancelClick = useCallback(() => {
    onCancel?.()
  }, [onCancel])

  // Character count
  const charCount = value.length
  const isNearLimit = charCount > maxLength * 0.9
  const isAtLimit = charCount >= maxLength

  return (
    <div
      className={`
        border-t border-gray-200 dark:border-gray-700
        bg-white dark:bg-gray-900
        px-4 py-3
        ${className}
      `.trim().replace(/\s+/g, ' ')}
    >
      {/* Input container */}
      <div className="flex items-end gap-2">
        {/* Textarea */}
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            disabled={isDisabled}
            placeholder={placeholder}
            rows={1}
            maxLength={maxLength}
            aria-label="Message input"
            aria-describedby="char-count-hint"
            className={`
              w-full resize-none
              px-4 py-2.5
              bg-gray-100 dark:bg-gray-800
              text-gray-900 dark:text-gray-100
              placeholder-gray-500 dark:placeholder-gray-400
              border border-gray-200 dark:border-gray-700
              rounded-xl
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              disabled:opacity-50 disabled:cursor-not-allowed
              text-sm sm:text-base
              transition-colors
            `.trim().replace(/\s+/g, ' ')}
            style={{
              minHeight: `${MIN_HEIGHT}px`,
              maxHeight: `${MAX_HEIGHT}px`,
            }}
          />

          {/* Character count */}
          <span
            id="char-count-hint"
            className={`
              absolute bottom-2 right-3
              text-xs
              ${isAtLimit ? 'text-red-500' : isNearLimit ? 'text-amber-500' : 'text-gray-400'}
              transition-colors
            `.trim().replace(/\s+/g, ' ')}
            aria-live="polite"
          >
            {charCount}/{maxLength}
          </span>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          {/* Cancel button (shown during streaming) */}
          {isStreaming && onCancel && (
            <button
              type="button"
              onClick={handleCancelClick}
              className="
                px-3 py-2.5
                text-sm font-medium
                text-gray-700 dark:text-gray-300
                bg-gray-100 dark:bg-gray-800
                hover:bg-gray-200 dark:hover:bg-gray-700
                active:bg-gray-300 dark:active:bg-gray-600
                border border-gray-300 dark:border-gray-600
                rounded-xl
                transition-all duration-100
                active:scale-[0.98]
                focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2
              "
              aria-label="Cancel response"
            >
              Cancel
            </button>
          )}

          {/* Send button */}
          <button
            type="button"
            onClick={handleSendClick}
            disabled={isDisabled || !value.trim()}
            className="
              px-4 py-2.5
              text-sm font-medium
              text-white
              bg-blue-600 hover:bg-blue-700
              active:bg-blue-800
              disabled:bg-gray-300 dark:disabled:bg-gray-700
              disabled:text-gray-500 dark:disabled:text-gray-400
              disabled:cursor-not-allowed
              rounded-xl
              transition-all duration-100
              active:scale-[0.98]
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
            "
            aria-label="Send message"
          >
            {isDisabled && !isStreaming ? (
              <LoadingSpinner />
            ) : (
              <SendIcon />
            )}
          </button>
        </div>
      </div>

      {/* Keyboard hints */}
      <div className="mt-2 text-xs text-gray-400 dark:text-gray-500">
        <span className="hidden sm:inline">
          Press <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-[10px]">Enter</kbd> to send,{' '}
          <kbd className="px-1 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-[10px]">Shift+Enter</kbd> for new line
        </span>
      </div>
    </div>
  )
}

// ============================================================================
// Icons
// ============================================================================

/**
 * Send icon for the submit button.
 */
function SendIcon(): React.JSX.Element {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
      />
    </svg>
  )
}

/**
 * Loading spinner for processing state.
 */
function LoadingSpinner(): React.JSX.Element {
  return (
    <svg
      className="w-5 h-5 animate-spin"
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
  )
}

export default ChatInput
