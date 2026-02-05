/**
 * Chat Message Item Component
 *
 * Renders individual messages in the chat interface.
 * Handles different message roles, statuses, and accessibility.
 *
 * @module components/features/ai-chat/MessageItem
 *
 * @remarks
 * Features:
 * - Role-based styling (user/assistant/system)
 * - Status indicators (streaming/error)
 * - Retry button for failed messages
 * - Screen reader support
 *
 * @example
 * <MessageItem
 *   message={message}
 *   onRetry={() => handleRetry()}
 * />
 */

'use client'

import type React from 'react'
import { memo } from 'react'
import type { ChatMessage } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * MessageItem component props.
 */
interface MessageItemProps {
  /** Message data to display */
  message: ChatMessage
  /** Callback to retry failed message */
  onRetry: (() => void) | undefined
  /** Whether this is the last message in the list */
  isLast?: boolean
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Streaming indicator dots animation.
 */
function StreamingIndicator(): React.JSX.Element {
  return (
    <span
      className="inline-flex items-center gap-1 ml-2"
      aria-label="AI is typing"
      role="status"
    >
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce" />
    </span>
  )
}

/**
 * Error indicator with retry button.
 */
function ErrorIndicator({ onRetry }: { onRetry: (() => void) | undefined }): React.JSX.Element {
  return (
    <div className="flex items-center gap-2 mt-2 text-sm">
      <span className="text-red-600 dark:text-red-400" role="alert">
        Failed to send
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-2 py-1 text-xs font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 border border-red-300 dark:border-red-600 rounded hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          aria-label="Retry sending message"
        >
          Retry
        </button>
      )}
    </div>
  )
}

/**
 * Format timestamp to readable time.
 */
function formatTime(timestamp: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(timestamp))
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * Individual chat message display.
 *
 * Renders a single message with appropriate styling based on role and status.
 * Includes accessibility support for screen readers.
 *
 * @param props - Component props
 * @returns Rendered message item
 */
function MessageItemComponent({
  message,
  onRetry,
  isLast = false,
}: MessageItemProps): React.JSX.Element {
  const { role, content, status, timestamp } = message

  const isUser = role === 'user'
  const isAssistant = role === 'assistant'
  const isSystem = role === 'system'
  const isStreaming = status === 'streaming'
  const isError = status === 'error'

  // Role-based container classes
  const containerClasses = `
    flex w-full
    ${isUser ? 'justify-end' : 'justify-start'}
    ${isLast ? 'mb-4' : 'mb-3'}
  `

  // Message bubble classes
  const bubbleClasses = `
    max-w-[85%] sm:max-w-[75%] lg:max-w-[65%]
    px-4 py-3 rounded-2xl
    ${
      isUser
        ? 'bg-blue-600 text-white rounded-br-md'
        : isSystem
          ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-900 dark:text-amber-100 border border-amber-200 dark:border-amber-800'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-md'
    }
    ${isError ? 'border-2 border-red-300 dark:border-red-700' : ''}
    ${isStreaming ? 'animate-pulse' : ''}
  `

  // Screen reader label
  const ariaLabel = `${role === 'user' ? 'You' : 'Lumina'} said at ${formatTime(timestamp)}`

  return (
    <div
      className={containerClasses.trim().replace(/\s+/g, ' ')}
      role="listitem"
    >
      <div
        className={bubbleClasses.trim().replace(/\s+/g, ' ')}
        aria-label={ariaLabel}
      >
        {/* Message content */}
        <div className="whitespace-pre-wrap break-words text-sm sm:text-base">
          {content || (isStreaming && <span className="opacity-60">Thinking...</span>)}
          {isStreaming && <StreamingIndicator />}
        </div>

        {/* Timestamp (visually hidden, available to screen readers) */}
        <time
          dateTime={new Date(timestamp).toISOString()}
          className="sr-only"
        >
          {formatTime(timestamp)}
        </time>

        {/* Error state */}
        {isError && isAssistant && <ErrorIndicator onRetry={onRetry} />}
      </div>
    </div>
  )
}

/**
 * Memoized MessageItem to prevent unnecessary re-renders.
 *
 * Only re-renders when message content, status, or retry handler changes.
 */
export const MessageItem = memo(MessageItemComponent, (prev, next) => {
  return (
    prev.message.id === next.message.id &&
    prev.message.content === next.message.content &&
    prev.message.status === next.message.status &&
    prev.isLast === next.isLast &&
    prev.onRetry === next.onRetry
  )
})

MessageItem.displayName = 'MessageItem'

export default MessageItem
