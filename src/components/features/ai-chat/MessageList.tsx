/**
 * Chat Message List Component
 *
 * Scrollable container for chat messages with auto-scroll behavior.
 * Handles empty state and accessibility.
 *
 * @module components/features/ai-chat/MessageList
 *
 * @remarks
 * Features:
 * - Auto-scroll on new messages
 * - Respects user scroll position
 * - Empty state display
 * - Keyboard navigation support
 * - Virtualization-ready (future enhancement)
 *
 * @example
 * <MessageList
 *   messages={messages}
 *   isStreaming={isStreaming}
 *   onRetry={handleRetry}
 * />
 */

'use client'

import type React from 'react'
import { memo } from 'react'
import { MessageItem } from './MessageItem'
import { useAutoScroll, type ChatMessage } from './hooks'

// ============================================================================
// Types
// ============================================================================

/**
 * MessageList component props.
 */
interface MessageListProps {
  /** Array of messages to display */
  messages: ChatMessage[]
  /** Whether AI is currently streaming */
  isStreaming: boolean
  /** Callback to retry last failed message */
  onRetry?: () => void
  /** Custom class names */
  className?: string
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Empty state display when no messages exist.
 */
function EmptyState(): React.JSX.Element {
  return (
    <div
      className="flex flex-col items-center justify-center h-full text-center px-4"
      aria-live="polite"
    >
      <div className="w-16 h-16 mb-4 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-blue-600 dark:text-blue-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
        Start a conversation
      </h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs">
        Describe how you&apos;d like to customize your product. Try &quot;Make it blue and
        metallic&quot; or &quot;Give it a wooden finish&quot;.
      </p>
    </div>
  )
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * Scrollable message list with auto-scroll behavior.
 *
 * Automatically scrolls to bottom when new messages arrive,
 * unless the user has scrolled up to read history.
 *
 * @param props - Component props
 * @returns Rendered message list
 */
function MessageListComponent({
  messages,
  isStreaming,
  onRetry,
  className = '',
}: MessageListProps): React.JSX.Element {
  // Auto-scroll hook
  const containerRef = useAutoScroll(messages, isStreaming)

  const hasMessages = messages.length > 0

  return (
    <div
      ref={containerRef}
      className={`
        flex-1 overflow-y-auto
        px-4 py-4
        scroll-smooth
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      role="log"
      aria-label="Chat messages"
      aria-live="polite"
      aria-relevant="additions"
      tabIndex={0}
    >
      {hasMessages ? (
        <div
          role="list"
          aria-label="Message history"
          className="space-y-1"
        >
          {messages.map((message, index) => (
            <MessageItem
              key={message.id}
              message={message}
              isLast={index === messages.length - 1}
              onRetry={
                message.status === 'error' && index === messages.length - 1
                  ? onRetry
                  : undefined
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState />
      )}
    </div>
  )
}

/**
 * Memoized MessageList to prevent unnecessary re-renders.
 */
export const MessageList = memo(MessageListComponent)

MessageList.displayName = 'MessageList'

export default MessageList
