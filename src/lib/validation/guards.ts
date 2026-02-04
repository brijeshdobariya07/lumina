/**
 * Safety Guards
 *
 * Safety checks that detect and prevent dangerous conditions.
 * Each guard returns status, reason, and recovery action.
 *
 * @module lib/validation/guards
 *
 * @remarks
 * Guard Categories:
 * 1. Boundary guards (out-of-range values)
 * 2. State guards (corrupted/impossible state)
 * 3. Security guards (injection, XSS patterns)
 * 4. Rate guards (repeated failures)
 *
 * @example
 * const result = runSafetyGuards(config);
 * if (!result.safe) {
 *   handleUnsafeConfig(result);
 * }
 */

import type { ProductConfig, PartialProductConfig } from '@/types/config'
import { MATERIAL_TYPES, DEFAULT_CONFIG } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Guard check result.
 */
export interface GuardResult {
  /** Whether the check passed */
  safe: boolean
  /** Guard identifier */
  guardId: string
  /** Failure reason (if not safe) */
  reason?: string
  /** Recovery action recommendation */
  recovery?: RecoveryAction
  /** Additional context */
  context?: Record<string, unknown>
}

/**
 * Recovery action types.
 */
export type RecoveryAction =
  | 'revert' // Revert to last valid state
  | 'default' // Apply default configuration
  | 'correct' // Auto-correct the value
  | 'reject' // Reject the operation entirely
  | 'warn' // Allow but warn

/**
 * Combined guard results.
 */
export interface SafetyCheckResult {
  /** Whether all guards passed */
  safe: boolean
  /** Individual guard results */
  results: GuardResult[]
  /** Failed guards */
  failures: GuardResult[]
  /** Recommended recovery action */
  recommendedRecovery: RecoveryAction
}

/**
 * Safety guard definition.
 */
export interface SafetyGuard {
  /** Unique guard identifier */
  id: string
  /** Guard description */
  description: string
  /** Check function */
  check: (config: ProductConfig) => GuardResult
}

// ============================================================================
// Boundary Guards
// ============================================================================

/**
 * Checks if numeric values are within valid bounds.
 */
const boundaryGuards: SafetyGuard[] = [
  {
    id: 'roughness-bounds',
    description: 'Roughness must be between 0 and 1',
    check: (config) => {
      const { roughness } = config
      if (typeof roughness !== 'number' || isNaN(roughness)) {
        return {
          safe: false,
          guardId: 'roughness-bounds',
          reason: 'Roughness is not a valid number',
          recovery: 'default',
        }
      }
      if (roughness < 0 || roughness > 1) {
        return {
          safe: false,
          guardId: 'roughness-bounds',
          reason: `Roughness ${roughness} is outside valid range [0, 1]`,
          recovery: 'correct',
          context: { value: roughness, min: 0, max: 1 },
        }
      }
      return { safe: true, guardId: 'roughness-bounds' }
    },
  },
  {
    id: 'metalness-bounds',
    description: 'Metalness must be between 0 and 1',
    check: (config) => {
      const { metalness } = config
      if (typeof metalness !== 'number' || isNaN(metalness)) {
        return {
          safe: false,
          guardId: 'metalness-bounds',
          reason: 'Metalness is not a valid number',
          recovery: 'default',
        }
      }
      if (metalness < 0 || metalness > 1) {
        return {
          safe: false,
          guardId: 'metalness-bounds',
          reason: `Metalness ${metalness} is outside valid range [0, 1]`,
          recovery: 'correct',
          context: { value: metalness, min: 0, max: 1 },
        }
      }
      return { safe: true, guardId: 'metalness-bounds' }
    },
  },
]

// ============================================================================
// State Guards
// ============================================================================

/**
 * Checks for corrupted or impossible state.
 */
const stateGuards: SafetyGuard[] = [
  {
    id: 'valid-material',
    description: 'Material must be a known type',
    check: (config) => {
      if (!MATERIAL_TYPES.includes(config.material)) {
        return {
          safe: false,
          guardId: 'valid-material',
          reason: `Unknown material type: ${config.material}`,
          recovery: 'default',
          context: { value: config.material, allowed: MATERIAL_TYPES },
        }
      }
      return { safe: true, guardId: 'valid-material' }
    },
  },
  {
    id: 'valid-color-format',
    description: 'Color must be valid hex format',
    check: (config) => {
      if (typeof config.color !== 'string') {
        return {
          safe: false,
          guardId: 'valid-color-format',
          reason: 'Color is not a string',
          recovery: 'default',
        }
      }
      if (!/^#[0-9A-Fa-f]{6}$/.test(config.color)) {
        return {
          safe: false,
          guardId: 'valid-color-format',
          reason: `Invalid color format: ${config.color}`,
          recovery: 'default',
          context: { value: config.color, expected: '#RRGGBB' },
        }
      }
      return { safe: true, guardId: 'valid-color-format' }
    },
  },
  {
    id: 'valid-variant',
    description: 'Variant must be a non-empty string',
    check: (config) => {
      if (typeof config.variant !== 'string' || config.variant.trim() === '') {
        return {
          safe: false,
          guardId: 'valid-variant',
          reason: 'Variant is empty or invalid',
          recovery: 'default',
        }
      }
      return { safe: true, guardId: 'valid-variant' }
    },
  },
  {
    id: 'valid-options',
    description: 'Options must be a valid record',
    check: (config) => {
      if (typeof config.options !== 'object' || config.options === null || Array.isArray(config.options)) {
        return {
          safe: false,
          guardId: 'valid-options',
          reason: 'Options is not a valid object',
          recovery: 'default',
        }
      }
      // Check all values are booleans
      for (const [key, value] of Object.entries(config.options)) {
        if (typeof value !== 'boolean') {
          return {
            safe: false,
            guardId: 'valid-options',
            reason: `Option "${key}" has invalid value type: ${typeof value}`,
            recovery: 'correct',
            context: { key, value, expected: 'boolean' },
          }
        }
      }
      return { safe: true, guardId: 'valid-options' }
    },
  },
]

// ============================================================================
// Security Guards
// ============================================================================

/**
 * Patterns that indicate potential injection attempts.
 */
const INJECTION_PATTERNS = [
  // Script injection
  /<script\b[^>]*>/i,
  /<\/script>/i,
  // Event handlers
  /\bon\w+\s*=/i,
  // JavaScript URIs
  /javascript:/i,
  // Data URIs with scripts
  /data:[^,]*;base64,[A-Za-z0-9+/=]*<script/i,
  // SQL injection patterns
  /['";]\s*(or|and|union|select|insert|update|delete|drop)\s/i,
  // Template injection
  /\{\{[^}]*\}\}/,
  /\$\{[^}]*\}/,
]

/**
 * Checks for security threats in string values.
 */
const securityGuards: SafetyGuard[] = [
  {
    id: 'no-injection-color',
    description: 'Color must not contain injection patterns',
    check: (config) => {
      for (const pattern of INJECTION_PATTERNS) {
        if (pattern.test(config.color)) {
          return {
            safe: false,
            guardId: 'no-injection-color',
            reason: 'Potential injection pattern detected in color',
            recovery: 'reject',
          }
        }
      }
      return { safe: true, guardId: 'no-injection-color' }
    },
  },
  {
    id: 'no-injection-variant',
    description: 'Variant must not contain injection patterns',
    check: (config) => {
      for (const pattern of INJECTION_PATTERNS) {
        if (pattern.test(config.variant)) {
          return {
            safe: false,
            guardId: 'no-injection-variant',
            reason: 'Potential injection pattern detected in variant',
            recovery: 'reject',
          }
        }
      }
      return { safe: true, guardId: 'no-injection-variant' }
    },
  },
  {
    id: 'no-injection-options',
    description: 'Option keys must not contain injection patterns',
    check: (config) => {
      for (const key of Object.keys(config.options)) {
        for (const pattern of INJECTION_PATTERNS) {
          if (pattern.test(key)) {
            return {
              safe: false,
              guardId: 'no-injection-options',
              reason: `Potential injection pattern detected in option key: ${key}`,
              recovery: 'reject',
            }
          }
        }
      }
      return { safe: true, guardId: 'no-injection-options' }
    },
  },
  {
    id: 'safe-string-length',
    description: 'String values must not exceed safe length',
    check: (config) => {
      const MAX_LENGTH = 1000
      if (config.color.length > MAX_LENGTH) {
        return {
          safe: false,
          guardId: 'safe-string-length',
          reason: `Color exceeds maximum length (${MAX_LENGTH})`,
          recovery: 'reject',
        }
      }
      if (config.variant.length > MAX_LENGTH) {
        return {
          safe: false,
          guardId: 'safe-string-length',
          reason: `Variant exceeds maximum length (${MAX_LENGTH})`,
          recovery: 'reject',
        }
      }
      return { safe: true, guardId: 'safe-string-length' }
    },
  },
]

// ============================================================================
// All Guards
// ============================================================================

/**
 * All safety guards combined.
 */
export const ALL_GUARDS: SafetyGuard[] = [
  ...boundaryGuards,
  ...stateGuards,
  ...securityGuards,
]

// ============================================================================
// Guard Execution
// ============================================================================

/**
 * Runs all safety guards against a configuration.
 *
 * @param config - Configuration to check
 * @returns Combined safety check result
 */
export function runSafetyGuards(config: ProductConfig): SafetyCheckResult {
  const results: GuardResult[] = []
  const failures: GuardResult[] = []

  for (const guard of ALL_GUARDS) {
    const result = guard.check(config)
    results.push(result)
    if (!result.safe) {
      failures.push(result)
    }
  }

  // Determine recommended recovery
  let recommendedRecovery: RecoveryAction = 'warn'
  if (failures.length > 0) {
    // Prioritize: reject > revert > default > correct > warn
    if (failures.some((f) => f.recovery === 'reject')) {
      recommendedRecovery = 'reject'
    } else if (failures.some((f) => f.recovery === 'revert')) {
      recommendedRecovery = 'revert'
    } else if (failures.some((f) => f.recovery === 'default')) {
      recommendedRecovery = 'default'
    } else if (failures.some((f) => f.recovery === 'correct')) {
      recommendedRecovery = 'correct'
    }
  }

  return {
    safe: failures.length === 0,
    results,
    failures,
    recommendedRecovery,
  }
}

/**
 * Quick check if a configuration is safe.
 *
 * @param config - Configuration to check
 * @returns Whether config passes all guards
 */
export function isSafe(config: ProductConfig): boolean {
  return runSafetyGuards(config).safe
}

// ============================================================================
// Partial Config Guards
// ============================================================================

/**
 * Runs safety guards on a partial configuration.
 *
 * Only checks fields that are present in the partial.
 *
 * @param partial - Partial configuration
 * @returns Array of failed guards
 */
export function checkPartialSafety(partial: PartialProductConfig): GuardResult[] {
  const failures: GuardResult[] = []

  // Check color if present
  if (partial.color !== undefined) {
    if (!/^#[0-9A-Fa-f]{6}$/.test(partial.color)) {
      failures.push({
        safe: false,
        guardId: 'partial-color-format',
        reason: `Invalid color format: ${partial.color}`,
        recovery: 'reject',
      })
    }
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(partial.color)) {
        failures.push({
          safe: false,
          guardId: 'partial-color-injection',
          reason: 'Potential injection in color',
          recovery: 'reject',
        })
        break
      }
    }
  }

  // Check material if present
  if (partial.material !== undefined) {
    if (!MATERIAL_TYPES.includes(partial.material)) {
      failures.push({
        safe: false,
        guardId: 'partial-material-valid',
        reason: `Invalid material: ${partial.material}`,
        recovery: 'reject',
      })
    }
  }

  // Check roughness if present
  if (partial.roughness !== undefined) {
    if (typeof partial.roughness !== 'number' || isNaN(partial.roughness) ||
        partial.roughness < 0 || partial.roughness > 1) {
      failures.push({
        safe: false,
        guardId: 'partial-roughness-bounds',
        reason: `Invalid roughness: ${partial.roughness}`,
        recovery: 'correct',
      })
    }
  }

  // Check metalness if present
  if (partial.metalness !== undefined) {
    if (typeof partial.metalness !== 'number' || isNaN(partial.metalness) ||
        partial.metalness < 0 || partial.metalness > 1) {
      failures.push({
        safe: false,
        guardId: 'partial-metalness-bounds',
        reason: `Invalid metalness: ${partial.metalness}`,
        recovery: 'correct',
      })
    }
  }

  // Check variant if present
  if (partial.variant !== undefined) {
    if (typeof partial.variant !== 'string' || partial.variant.trim() === '') {
      failures.push({
        safe: false,
        guardId: 'partial-variant-valid',
        reason: 'Invalid variant',
        recovery: 'reject',
      })
    }
    for (const pattern of INJECTION_PATTERNS) {
      if (pattern.test(partial.variant)) {
        failures.push({
          safe: false,
          guardId: 'partial-variant-injection',
          reason: 'Potential injection in variant',
          recovery: 'reject',
        })
        break
      }
    }
  }

  return failures
}

// ============================================================================
// Recovery Helpers
// ============================================================================

/**
 * Applies recovery action to get a safe configuration.
 *
 * @param config - Original configuration
 * @param result - Safety check result
 * @param lastValid - Last known valid configuration
 * @returns Safe configuration
 */
export function applyRecovery(
  config: ProductConfig,
  result: SafetyCheckResult,
  lastValid: ProductConfig = DEFAULT_CONFIG
): ProductConfig {
  switch (result.recommendedRecovery) {
    case 'reject':
      // Return last valid or default
      return lastValid

    case 'revert':
      // Return last valid
      return lastValid

    case 'default':
      // Return default config
      return DEFAULT_CONFIG

    case 'correct':
      // Auto-correct values
      return {
        ...config,
        roughness: Math.max(0, Math.min(1, config.roughness)),
        metalness: Math.max(0, Math.min(1, config.metalness)),
        color: /^#[0-9A-Fa-f]{6}$/.test(config.color) ? config.color : DEFAULT_CONFIG.color,
        material: MATERIAL_TYPES.includes(config.material) ? config.material : DEFAULT_CONFIG.material,
        variant: config.variant.trim() || DEFAULT_CONFIG.variant,
      }

    case 'warn':
    default:
      // Allow with original values
      return config
  }
}
