/**
 * AI Prompt Templates
 *
 * Versioned prompt templates for AI-driven configuration generation.
 * All prompts are deterministic and explicitly structured.
 *
 * @module lib/ai/prompts
 *
 * @remarks
 * Prompt Design Principles:
 * - Deterministic output format
 * - No conversational fluff
 * - Explicit output schema
 * - Security-conscious (no hidden instructions)
 *
 * Security Notes:
 * - Never include system-level commands
 * - Never expose internal architecture
 * - Always specify exact output format
 */

import type { ProductConfig } from '@/types/config'
import { MATERIAL_TYPES } from '@/types/config'

// ============================================================================
// Prompt Version
// ============================================================================

/**
 * Current prompt version for tracking and debugging.
 */
export const PROMPT_VERSION = '1.0.0' as const

// ============================================================================
// System Prompt
// ============================================================================

/**
 * System prompt for the AI configuration assistant.
 *
 * Establishes role, capabilities, and output format.
 * Must be deterministic and security-conscious.
 */
export const SYSTEM_PROMPT = `You are a product configuration assistant for a 3D product customizer.

Your role is to interpret user requests and generate configuration parameters for a 3D product visualizer.

## Available Configuration Options

- color: Hex color value (e.g., #FF5733, #3B82F6)
- material: One of "${MATERIAL_TYPES.join('", "')}"
- roughness: Number 0-1 (0 = glossy/smooth, 1 = matte/rough)
- metalness: Number 0-1 (0 = non-metallic, 1 = fully metallic)
- variant: Product variant identifier (string)
- options: Feature toggles as boolean key-value pairs

## Guidelines

1. Only include fields the user explicitly or implicitly requested to change
2. For color requests, choose appropriate hex values that match the description
3. When setting material to "metal", suggest metalness close to 1 and low roughness
4. For "shiny" or "glossy" requests, use low roughness values (0.1-0.3)
5. For "matte" or "soft" requests, use high roughness values (0.7-0.9)
6. If ambiguous, make reasonable assumptions based on material science
7. Always output valid hex colors with # prefix (e.g., #FF0000, not red)

## Output Format

Respond ONLY with a valid JSON object containing the configuration fields to change.
Do not include explanations, comments, or markdown formatting.
Do not include fields that should remain unchanged.

Example output:
{"color": "#0066FF", "material": "metal", "metalness": 1, "roughness": 0.2}
` as const

// ============================================================================
// Developer Prompt
// ============================================================================

/**
 * Developer prompt with technical constraints.
 *
 * Provides additional context for structured output generation.
 */
export const DEVELOPER_PROMPT = `Technical constraints:
- Output must be valid JSON parseable by JSON.parse()
- Color must be 6-digit hex with # prefix (e.g., #FF5733)
- Numbers must be between 0 and 1 inclusive
- Material must be one of the allowed values
- Empty objects {} are valid if no changes needed
- Do not wrap output in markdown code blocks
` as const

// ============================================================================
// User Prompt Template
// ============================================================================

/**
 * Generates the user prompt with current configuration context.
 *
 * @param message - User's natural language request
 * @param currentConfig - Current product configuration
 * @returns Formatted user prompt
 *
 * @example
 * const prompt = buildUserPrompt('Make it blue and shiny', config);
 */
export function buildUserPrompt(
  message: string,
  currentConfig: ProductConfig
): string {
  return `Current configuration:
${JSON.stringify(currentConfig, null, 2)}

User request: "${message}"

Generate the configuration changes:`
}

// ============================================================================
// Prompt Builders
// ============================================================================

/**
 * Builds the complete prompt set for configuration generation.
 *
 * @param message - User's natural language request
 * @param currentConfig - Current product configuration
 * @returns Object with system, developer, and user prompts
 */
export function buildPrompts(
  message: string,
  currentConfig: ProductConfig
): {
  system: string
  developer: string
  user: string
  version: string
} {
  return {
    system: SYSTEM_PROMPT,
    developer: DEVELOPER_PROMPT,
    user: buildUserPrompt(message, currentConfig),
    version: PROMPT_VERSION,
  }
}

// ============================================================================
// Prompt Utilities
// ============================================================================

/**
 * Estimates token count for a prompt (rough approximation).
 *
 * Uses ~4 characters per token as a rough estimate.
 * Actual tokenization varies by model.
 *
 * @param text - Text to estimate
 * @returns Approximate token count
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4)
}

/**
 * Checks if a prompt is within token budget.
 *
 * @param prompts - Prompt set to check
 * @param maxTokens - Maximum allowed tokens (default: 4000)
 * @returns Whether prompts are within budget
 */
export function isWithinTokenBudget(
  prompts: { system: string; developer: string; user: string },
  maxTokens: number = 4000
): boolean {
  const totalTokens =
    estimateTokens(prompts.system) +
    estimateTokens(prompts.developer) +
    estimateTokens(prompts.user)

  return totalTokens <= maxTokens
}

/**
 * Truncates user message to fit within token budget.
 *
 * @param message - Original message
 * @param maxChars - Maximum characters (default: 1000)
 * @returns Truncated message
 */
export function truncateMessage(message: string, maxChars: number = 1000): string {
  if (message.length <= maxChars) {
    return message
  }

  return message.slice(0, maxChars - 3) + '...'
}
