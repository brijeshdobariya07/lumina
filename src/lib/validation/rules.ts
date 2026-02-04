/**
 * Business Rules & Constraints
 *
 * Centralized business rules for configuration validation.
 * Enforces material compatibility, range relationships, and dependencies.
 *
 * @module lib/validation/rules
 *
 * @remarks
 * Rule Categories:
 * 1. Material constraints (roughness/metalness ranges)
 * 2. Option dependencies (feature prerequisites)
 * 3. Variant availability (valid combinations)
 * 4. Range relationships (min/max bounds)
 *
 * @example
 * const violations = checkBusinessRules(config);
 * if (violations.length > 0) {
 *   handleViolations(violations);
 * }
 */

import type { ProductConfig, MaterialType, PartialProductConfig } from '@/types/config'
import { MATERIAL_TYPES, DEFAULT_CONFIG } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * Rule violation severity levels.
 */
export type ViolationSeverity = 'error' | 'warning' | 'info'

/**
 * Rule violation result.
 */
export interface RuleViolation {
  /** Rule identifier */
  ruleId: string
  /** Affected field */
  field: keyof ProductConfig | string
  /** Violation message */
  message: string
  /** Severity level */
  severity: ViolationSeverity
  /** Suggested fix (if available) */
  suggestion?: Partial<ProductConfig>
}

/**
 * Business rule definition.
 */
export interface BusinessRule {
  /** Unique rule identifier */
  id: string
  /** Rule description */
  description: string
  /** Check function */
  check: (config: ProductConfig) => RuleViolation | null
}

// ============================================================================
// Material Constraints
// ============================================================================

/**
 * Material property constraints.
 *
 * Defines valid ranges for roughness and metalness per material.
 */
export const MATERIAL_CONSTRAINTS: Record<
  MaterialType,
  {
    roughness: { min: number; max: number; default: number }
    metalness: { min: number; max: number; default: number }
  }
> = {
  plastic: {
    roughness: { min: 0.2, max: 0.9, default: 0.5 },
    metalness: { min: 0, max: 0.1, default: 0 },
  },
  metal: {
    roughness: { min: 0.05, max: 0.6, default: 0.2 },
    metalness: { min: 0.7, max: 1, default: 1 },
  },
  wood: {
    roughness: { min: 0.5, max: 1, default: 0.8 },
    metalness: { min: 0, max: 0.05, default: 0 },
  },
  fabric: {
    roughness: { min: 0.7, max: 1, default: 0.9 },
    metalness: { min: 0, max: 0, default: 0 },
  },
  glass: {
    roughness: { min: 0, max: 0.3, default: 0.05 },
    metalness: { min: 0, max: 0.3, default: 0 },
  },
  ceramic: {
    roughness: { min: 0.1, max: 0.7, default: 0.3 },
    metalness: { min: 0, max: 0.2, default: 0 },
  },
}

/**
 * Gets material constraints for a given material type.
 *
 * @param material - Material type
 * @returns Constraints or default plastic constraints
 */
export function getMaterialConstraints(material: MaterialType) {
  return MATERIAL_CONSTRAINTS[material] ?? MATERIAL_CONSTRAINTS.plastic
}

// ============================================================================
// Business Rules
// ============================================================================

/**
 * All business rules for configuration validation.
 */
export const BUSINESS_RULES: BusinessRule[] = [
  // Material-roughness compatibility
  {
    id: 'material-roughness-range',
    description: 'Roughness must be within valid range for material',
    check: (config) => {
      const constraints = getMaterialConstraints(config.material)
      if (config.roughness < constraints.roughness.min || config.roughness > constraints.roughness.max) {
        return {
          ruleId: 'material-roughness-range',
          field: 'roughness',
          message: `Roughness ${config.roughness} is outside valid range [${constraints.roughness.min}, ${constraints.roughness.max}] for ${config.material}`,
          severity: 'warning',
          suggestion: {
            roughness: Math.max(constraints.roughness.min, Math.min(constraints.roughness.max, config.roughness)),
          },
        }
      }
      return null
    },
  },

  // Material-metalness compatibility
  {
    id: 'material-metalness-range',
    description: 'Metalness must be within valid range for material',
    check: (config) => {
      const constraints = getMaterialConstraints(config.material)
      if (config.metalness < constraints.metalness.min || config.metalness > constraints.metalness.max) {
        return {
          ruleId: 'material-metalness-range',
          field: 'metalness',
          message: `Metalness ${config.metalness} is outside valid range [${constraints.metalness.min}, ${constraints.metalness.max}] for ${config.material}`,
          severity: 'warning',
          suggestion: {
            metalness: Math.max(constraints.metalness.min, Math.min(constraints.metalness.max, config.metalness)),
          },
        }
      }
      return null
    },
  },

  // Glass special case
  {
    id: 'glass-metalness-limit',
    description: 'Glass cannot have high metalness',
    check: (config) => {
      if (config.material === 'glass' && config.metalness > 0.3) {
        return {
          ruleId: 'glass-metalness-limit',
          field: 'metalness',
          message: 'Glass material cannot have metalness above 0.3',
          severity: 'error',
          suggestion: { metalness: 0.3 },
        }
      }
      return null
    },
  },

  // Fabric special case
  {
    id: 'fabric-metalness-zero',
    description: 'Fabric cannot have any metalness',
    check: (config) => {
      if (config.material === 'fabric' && config.metalness > 0) {
        return {
          ruleId: 'fabric-metalness-zero',
          field: 'metalness',
          message: 'Fabric material cannot have metalness',
          severity: 'error',
          suggestion: { metalness: 0 },
        }
      }
      return null
    },
  },

  // Color format validation
  {
    id: 'color-format',
    description: 'Color must be valid hex format',
    check: (config) => {
      if (!/^#[0-9A-Fa-f]{6}$/.test(config.color)) {
        return {
          ruleId: 'color-format',
          field: 'color',
          message: `Invalid color format: ${config.color}. Expected #RRGGBB`,
          severity: 'error',
          suggestion: { color: DEFAULT_CONFIG.color },
        }
      }
      return null
    },
  },

  // Variant non-empty
  {
    id: 'variant-non-empty',
    description: 'Variant cannot be empty',
    check: (config) => {
      if (!config.variant || config.variant.trim() === '') {
        return {
          ruleId: 'variant-non-empty',
          field: 'variant',
          message: 'Variant identifier cannot be empty',
          severity: 'error',
          suggestion: { variant: DEFAULT_CONFIG.variant },
        }
      }
      return null
    },
  },

  // Material validity
  {
    id: 'material-valid',
    description: 'Material must be a supported type',
    check: (config) => {
      if (!MATERIAL_TYPES.includes(config.material)) {
        return {
          ruleId: 'material-valid',
          field: 'material',
          message: `Invalid material: ${config.material}. Must be one of: ${MATERIAL_TYPES.join(', ')}`,
          severity: 'error',
          suggestion: { material: DEFAULT_CONFIG.material },
        }
      }
      return null
    },
  },

  // Options limit
  {
    id: 'options-limit',
    description: 'Options count must not exceed limit',
    check: (config) => {
      const optionCount = Object.keys(config.options).length
      if (optionCount > 20) {
        return {
          ruleId: 'options-limit',
          field: 'options',
          message: `Too many options (${optionCount}). Maximum is 20.`,
          severity: 'error',
        }
      }
      return null
    },
  },
]

// ============================================================================
// Rule Checking Functions
// ============================================================================

/**
 * Checks all business rules against a configuration.
 *
 * @param config - Configuration to check
 * @returns Array of violations (empty if all pass)
 */
export function checkBusinessRules(config: ProductConfig): RuleViolation[] {
  const violations: RuleViolation[] = []

  for (const rule of BUSINESS_RULES) {
    const violation = rule.check(config)
    if (violation) {
      violations.push(violation)
    }
  }

  return violations
}

/**
 * Checks if a configuration has any error-level violations.
 *
 * @param config - Configuration to check
 * @returns Whether config has errors
 */
export function hasErrors(config: ProductConfig): boolean {
  const violations = checkBusinessRules(config)
  return violations.some((v) => v.severity === 'error')
}

/**
 * Gets all suggestions for fixing violations.
 *
 * @param violations - Array of violations
 * @returns Merged suggestion object
 */
export function getSuggestions(violations: RuleViolation[]): Partial<ProductConfig> {
  const suggestions: Partial<ProductConfig> = {}

  for (const violation of violations) {
    if (violation.suggestion) {
      Object.assign(suggestions, violation.suggestion)
    }
  }

  return suggestions
}

/**
 * Auto-corrects a configuration based on material constraints.
 *
 * @param config - Configuration to correct
 * @returns Corrected configuration
 */
export function autoCorrectForMaterial(config: ProductConfig): ProductConfig {
  const constraints = getMaterialConstraints(config.material)

  return {
    ...config,
    roughness: Math.max(
      constraints.roughness.min,
      Math.min(constraints.roughness.max, config.roughness)
    ),
    metalness: Math.max(
      constraints.metalness.min,
      Math.min(constraints.metalness.max, config.metalness)
    ),
  }
}

// ============================================================================
// Partial Config Rules
// ============================================================================

/**
 * Validates a partial configuration update.
 *
 * Checks only the fields present in the partial update.
 *
 * @param partial - Partial configuration
 * @param base - Base configuration for context
 * @returns Array of violations
 */
export function checkPartialRules(
  partial: PartialProductConfig,
  base: ProductConfig = DEFAULT_CONFIG
): RuleViolation[] {
  // Merge partial with base to get full config
  const merged: ProductConfig = {
    color: partial.color ?? base.color,
    material: partial.material ?? base.material,
    roughness: partial.roughness ?? base.roughness,
    metalness: partial.metalness ?? base.metalness,
    variant: partial.variant ?? base.variant,
    options: { ...base.options, ...(partial.options ?? {}) },
  }

  // Run all rules on merged config
  return checkBusinessRules(merged)
}
