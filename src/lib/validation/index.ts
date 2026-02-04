/**
 * Validation Module Exports
 *
 * Centralized exports for all validation utilities.
 *
 * @module lib/validation
 */

// ============================================================================
// Pipeline
// ============================================================================

export {
  // Main validation functions
  validateConfiguration,
  validatePartialConfiguration,
  mergeAndValidate,

  // Quick validators
  isValidConfig,
  isValidPartialConfig,
  ensureValidConfig,

  // Error helpers
  getValidationErrorMessage,

  // Types
  type ErrorClass,
  type ValidationError,
  type ValidationSuccess,
  type ValidationFailure,
  type ValidationResult,
  type PartialValidationResult,
} from './pipeline'

// ============================================================================
// Business Rules
// ============================================================================

export {
  // Rule checking
  checkBusinessRules,
  hasErrors,
  getSuggestions,
  autoCorrectForMaterial,
  checkPartialRules,

  // Material constraints
  MATERIAL_CONSTRAINTS,
  getMaterialConstraints,

  // Rules list
  BUSINESS_RULES,

  // Types
  type ViolationSeverity,
  type RuleViolation,
  type BusinessRule,
} from './rules'

// ============================================================================
// Safety Guards
// ============================================================================

export {
  // Guard execution
  runSafetyGuards,
  isSafe,
  checkPartialSafety,
  applyRecovery,

  // Guards list
  ALL_GUARDS,

  // Types
  type GuardResult,
  type RecoveryAction,
  type SafetyCheckResult,
  type SafetyGuard,
} from './guards'
