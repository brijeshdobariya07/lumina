/**
 * Chat Panel Component
 *
 * Main container for the AI chat interface.
 * Integrates message list, input, and header into a cohesive panel.
 *
 * @module components/features/ai-chat/ChatPanel
 *
 * @remarks
 * Layout:
 * - Fixed header with title and controls
 * - Scrollable message list (flex-1)
 * - Sticky input bar at bottom
 *
 * Features:
 * - Mobile-first responsive design
 * - Full AI integration
 * - Error handling with retry
 * - Clear conversation option
 * - Accessible controls
 *
 * @example
 * // Basic usage
 * <ChatPanel />
 *
 * // With configuration callback
 * <ChatPanel onConfigApplied={(config) => console.log(config)} />
 *
 * // Controlled visibility
 * {isOpen && <ChatPanel onClose={() => setIsOpen(false)} />}
 */

'use client'

import type React from 'react'
import { useCallback } from 'react'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'
import { useChat, type UseChatOptions } from './hooks'
import type { PartialProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * ChatPanel component props.
 */
interface ChatPanelProps {
  /** Callback when configuration is applied */
  onConfigApplied?: (config: PartialProductConfig) => void
  /** Callback to close the panel */
  onClose?: () => void
  /** Maximum message length */
  maxMessageLength?: number
  /** Custom class names */
  className?: string
}

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Chat panel header with title and controls.
 */
function ChatHeader({
  onClose,
  onClear,
  hasMessages,
}: {
  onClose: (() => void) | undefined
  onClear: () => void
  hasMessages: boolean
}): React.JSX.Element {
  return (
    <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {/* Title */}
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <svg
            className="w-4 h-4 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            Lumina AI
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Product Configuration Assistant
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1">
        {/* Clear button */}
        {hasMessages && (
          <button
            type="button"
            onClick={onClear}
            className="
              p-2 rounded-lg
              text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
              hover:bg-gray-100 dark:hover:bg-gray-800
              transition-colors
              focus:outline-none focus:ring-2 focus:ring-gray-500
            "
            aria-label="Clear conversation"
            title="Clear conversation"
          >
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
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}

        {/* Close button */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="
              p-2 rounded-lg
              text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
              hover:bg-gray-100 dark:hover:bg-gray-800
              transition-colors
              focus:outline-none focus:ring-2 focus:ring-gray-500
            "
            aria-label="Close chat panel"
            title="Close"
          >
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        )}
      </div>
    </header>
  )
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * Complete chat panel for AI configuration.
 *
 * Provides a full-featured chat interface that integrates with the
 * AI configuration pipeline. Handles all message lifecycle, streaming,
 * and error states.
 *
 * @param props - Component props
 * @returns Rendered chat panel
 *
 * @example
 * function Configurator() {
 *   const [chatOpen, setChatOpen] = useState(false);
 *
 *   return (
 *     <div className="flex">
 *       <Canvas3D />
 *       {chatOpen && (
 *         <ChatPanel
 *           onClose={() => setChatOpen(false)}
 *           onConfigApplied={(config) => {
 *             console.log('Applied:', config);
 *           }}
 *         />
 *       )}
 *     </div>
 *   );
 * }
 */
export function ChatPanel({
  onConfigApplied,
  onClose,
  maxMessageLength = 1000,
  className = '',
}: ChatPanelProps): React.JSX.Element {
  // Chat state management
  const chatOptions: UseChatOptions = {
    maxMessageLength,
  }

  // Only add callback if defined
  if (onConfigApplied) {
    chatOptions.onConfigApplied = onConfigApplied
  }

  const {
    messages,
    sendMessage,
    cancelStream,
    retryLastMessage,
    clearMessages,
    isProcessing,
    isStreaming,
    inputValue,
    setInputValue,
  } = useChat(chatOptions)

  // Handle send
  const handleSend = useCallback(
    (message: string) => {
      sendMessage(message)
    },
    [sendMessage]
  )

  // Handle retry
  const handleRetry = useCallback(() => {
    retryLastMessage()
  }, [retryLastMessage])

  // Handle clear
  const handleClear = useCallback(() => {
    clearMessages()
  }, [clearMessages])

  return (
    <section
      className={`
        flex flex-col
        h-full w-full
        bg-white dark:bg-gray-900
        ${className}
      `.trim().replace(/\s+/g, ' ')}
      aria-label="AI Chat Interface"
      role="region"
    >
      {/* Header */}
      <ChatHeader
        onClose={onClose}
        onClear={handleClear}
        hasMessages={messages.length > 0}
      />

      {/* Messages */}
      <MessageList
        messages={messages}
        isStreaming={isStreaming}
        onRetry={handleRetry}
        className="flex-1 min-h-0"
      />

      {/* Input */}
      <ChatInput
        value={inputValue}
        onChange={setInputValue}
        onSend={handleSend}
        onCancel={isStreaming ? cancelStream : undefined}
        isDisabled={isProcessing}
        isStreaming={isStreaming}
        maxLength={maxMessageLength}
        placeholder="Describe your configuration..."
      />
    </section>
  )
}

export default ChatPanel
