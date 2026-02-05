/**
 * AI Chat Feature Exports
 *
 * Centralized exports for the AI chat interface components.
 *
 * @module components/features/ai-chat
 */

// Main panel
export { ChatPanel, default } from './ChatPanel'

// Subcomponents
export { MessageList } from './MessageList'
export { MessageItem } from './MessageItem'
export { ChatInput } from './ChatInput'

// Hooks and types
export {
  useChat,
  useAutoScroll,
  type ChatMessage,
  type MessageRole,
  type MessageStatus,
  type UseChatOptions,
  type UseChatReturn,
} from './hooks'
