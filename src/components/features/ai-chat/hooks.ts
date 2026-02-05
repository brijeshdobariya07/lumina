/**
 * Chat Interface Hooks & Types
 *
 * Local state management for the chat interface.
 * Provides message handling, streaming integration, and UI state.
 *
 * @module components/features/ai-chat/hooks
 *
 * @remarks
 * State is isolated from the global config store as per Module 5.1 spec.
 * Uses local React state for chat-specific concerns.
 *
 * @example
 * const { messages, sendMessage, isProcessing } = useChat();
 */

'use client'

import { useCallback, useState, useRef, useEffect } from 'react'
import { useAIStream, type UseAIStreamOptions } from '@/lib/hooks/use-ai-stream'
import type { PartialProductConfig } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Message role identifier.
 * - user: Message from the user
 * - assistant: Response from AI
 * - system: System notification (errors, etc.)
 */
export type MessageRole = 'user' | 'assistant' | 'system'

/**
 * Message status for UI rendering.
 * - sending: User message being processed
 * - streaming: AI response being streamed
 * - complete: Message fully received
 * - error: Message failed
 */
export type MessageStatus = 'sending' | 'streaming' | 'complete' | 'error'

/**
 * Chat message model.
 *
 * Represents a single message in the conversation.
 */
export interface ChatMessage {
  /** Unique message identifier */
  id: string
  /** Message author role */
  role: MessageRole
  /** Message text content */
  content: string
  /** Current message status */
  status: MessageStatus
  /** Message timestamp (Unix ms) */
  timestamp: number
  /** Applied configuration (for assistant messages) */
  appliedConfig?: PartialProductConfig
  /** Error details (for error status) */
  errorMessage?: string
}

/**
 * Chat hook options.
 */
export interface UseChatOptions {
  /** Maximum message length */
  maxMessageLength?: number
  /** Callback when configuration is applied */
  onConfigApplied?: (config: PartialProductConfig) => void
  /** Callback on error */
  onError?: (error: Error) => void
}

/**
 * Chat hook return type.
 */
export interface UseChatReturn {
  /** All messages in the conversation */
  messages: ChatMessage[]
  /** Send a new message */
  sendMessage: (content: string) => Promise<void>
  /** Cancel current streaming response */
  cancelStream: () => void
  /** Retry last failed message */
  retryLastMessage: () => Promise<void>
  /** Clear all messages */
  clearMessages: () => void
  /** Whether AI is processing */
  isProcessing: boolean
  /** Whether AI is streaming */
  isStreaming: boolean
  /** Current input value (controlled) */
  inputValue: string
  /** Set input value */
  setInputValue: (value: string) => void
  /** Current streaming content preview */
  streamingContent: string
}

// ============================================================================
// Constants
// ============================================================================

/** Default maximum message length */
const DEFAULT_MAX_MESSAGE_LENGTH = 1000

/** Generate unique ID for messages */
function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

// ============================================================================
// Hook Implementation
// ============================================================================

/**
 * Chat interface state management hook.
 *
 * Manages conversation state, integrates with AI streaming,
 * and provides message lifecycle handling.
 *
 * @param options - Hook configuration
 * @returns Chat state and controls
 *
 * @example
 * function ChatInterface() {
 *   const {
 *     messages,
 *     sendMessage,
 *     isProcessing,
 *     inputValue,
 *     setInputValue,
 *   } = useChat();
 *
 *   return (
 *     <div>
 *       {messages.map(msg => <Message key={msg.id} {...msg} />)}
 *       <input
 *         value={inputValue}
 *         onChange={e => setInputValue(e.target.value)}
 *         onKeyDown={e => e.key === 'Enter' && sendMessage(inputValue)}
 *       />
 *     </div>
 *   );
 * }
 */
export function useChat(options: UseChatOptions = {}): UseChatReturn {
  const {
    maxMessageLength = DEFAULT_MAX_MESSAGE_LENGTH,
    onConfigApplied,
    onError,
  } = options

  // State
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [streamingContent, setStreamingContent] = useState('')

  // Refs
  const lastUserMessageRef = useRef<string>('')
  const currentAssistantIdRef = useRef<string | null>(null)

  // AI stream callbacks
  const handlePartial = useCallback((config: PartialProductConfig) => {
    // Build streaming content preview from config
    const parts: string[] = []
    if (config.color) parts.push(`Color: ${config.color}`)
    if (config.material) parts.push(`Material: ${config.material}`)
    if (config.roughness !== undefined) parts.push(`Roughness: ${config.roughness}`)
    if (config.metalness !== undefined) parts.push(`Metalness: ${config.metalness}`)
    if (config.variant) parts.push(`Variant: ${config.variant}`)

    setStreamingContent(parts.join('\n'))
  }, [])

  const handleComplete = useCallback(
    (config: PartialProductConfig) => {
      // Build final content
      const parts: string[] = []
      if (config.color) parts.push(`Color: ${config.color}`)
      if (config.material) parts.push(`Material: ${config.material}`)
      if (config.roughness !== undefined) parts.push(`Roughness: ${(config.roughness * 100).toFixed(0)}%`)
      if (config.metalness !== undefined) parts.push(`Metalness: ${(config.metalness * 100).toFixed(0)}%`)
      if (config.variant) parts.push(`Variant: ${config.variant}`)

      const finalContent =
        parts.length > 0
          ? `I've updated the configuration:\n${parts.join('\n')}`
          : 'Configuration updated.'

      // Update assistant message to complete
      if (currentAssistantIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === currentAssistantIdRef.current
              ? {
                  ...msg,
                  content: finalContent,
                  status: 'complete' as const,
                  appliedConfig: config,
                }
              : msg
          )
        )
        currentAssistantIdRef.current = null
      }

      setStreamingContent('')
      onConfigApplied?.(config)
    },
    [onConfigApplied]
  )

  const handleError = useCallback(
    (error: Error) => {
      // Update assistant message to error state
      if (currentAssistantIdRef.current) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === currentAssistantIdRef.current
              ? {
                  ...msg,
                  content: 'Sorry, something went wrong. Please try again.',
                  status: 'error' as const,
                  errorMessage: error.message,
                }
              : msg
          )
        )
        currentAssistantIdRef.current = null
      }

      setStreamingContent('')
      onError?.(error)
    },
    [onError]
  )

  // AI stream hook
  const streamOptions: UseAIStreamOptions = {
    onPartial: handlePartial,
    onComplete: handleComplete,
    onError: handleError,
    autoApply: true,
  }

  const { generate, cancel, isStreaming, isConnecting } = useAIStream(streamOptions)

  const isProcessing = isStreaming || isConnecting

  // Send message
  const sendMessage = useCallback(
    async (content: string) => {
      const trimmedContent = content.trim()

      // Validate
      if (!trimmedContent) return
      if (trimmedContent.length > maxMessageLength) return
      if (isProcessing) return

      // Store for retry
      lastUserMessageRef.current = trimmedContent

      // Create user message
      const userMessage: ChatMessage = {
        id: generateMessageId(),
        role: 'user',
        content: trimmedContent,
        status: 'complete',
        timestamp: Date.now(),
      }

      // Create assistant placeholder
      const assistantMessage: ChatMessage = {
        id: generateMessageId(),
        role: 'assistant',
        content: '',
        status: 'streaming',
        timestamp: Date.now(),
      }

      currentAssistantIdRef.current = assistantMessage.id

      // Add messages
      setMessages((prev) => [...prev, userMessage, assistantMessage])
      setInputValue('')
      setStreamingContent('')

      // Trigger AI generation
      await generate(trimmedContent)
    },
    [generate, isProcessing, maxMessageLength]
  )

  // Cancel stream
  const cancelStream = useCallback(() => {
    cancel()

    // Update assistant message
    if (currentAssistantIdRef.current) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === currentAssistantIdRef.current
            ? {
                ...msg,
                content: streamingContent || 'Cancelled.',
                status: 'complete' as const,
              }
            : msg
        )
      )
      currentAssistantIdRef.current = null
    }

    setStreamingContent('')
  }, [cancel, streamingContent])

  // Retry last message
  const retryLastMessage = useCallback(async () => {
    if (!lastUserMessageRef.current || isProcessing) return

    // Remove last assistant message if it was an error
    setMessages((prev) => {
      const lastMsg = prev[prev.length - 1]
      if (lastMsg?.role === 'assistant' && lastMsg.status === 'error') {
        return prev.slice(0, -1)
      }
      return prev
    })

    // Resend
    await sendMessage(lastUserMessageRef.current)
  }, [isProcessing, sendMessage])

  // Clear messages
  const clearMessages = useCallback(() => {
    setMessages([])
    setInputValue('')
    setStreamingContent('')
    lastUserMessageRef.current = ''
    currentAssistantIdRef.current = null
  }, [])

  // Update streaming message content in real-time
  useEffect(() => {
    if (isStreaming && currentAssistantIdRef.current && streamingContent) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === currentAssistantIdRef.current
            ? { ...msg, content: streamingContent }
            : msg
        )
      )
    }
  }, [isStreaming, streamingContent])

  return {
    messages,
    sendMessage,
    cancelStream,
    retryLastMessage,
    clearMessages,
    isProcessing,
    isStreaming,
    inputValue,
    setInputValue,
    streamingContent,
  }
}

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook for auto-scroll behavior in message list.
 *
 * Auto-scrolls when new messages arrive, but respects user scroll position.
 *
 * @param messages - Current message array
 * @param isStreaming - Whether AI is streaming
 * @returns Ref to attach to scroll container
 */
export function useAutoScroll(
  messages: ChatMessage[],
  isStreaming: boolean
): React.RefObject<HTMLDivElement | null> {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isNearBottomRef = useRef(true)

  // Track if user is near bottom
  const handleScroll = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    const { scrollTop, scrollHeight, clientHeight } = container
    const threshold = 100 // px from bottom
    isNearBottomRef.current = scrollHeight - scrollTop - clientHeight < threshold
  }, [])

  // Attach scroll listener
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    container.addEventListener('scroll', handleScroll, { passive: true })
    return () => container.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  // Auto-scroll on new messages or streaming updates
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Only scroll if near bottom
    if (isNearBottomRef.current) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: isStreaming ? 'auto' : 'smooth',
      })
    }
  }, [messages, isStreaming])

  return containerRef
}
