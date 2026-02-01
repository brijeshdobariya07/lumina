# Phase 2 — Module 2.1

## Configuration Types Definition

Status: Not Started  
Phase: State Architecture  
Module: 2.1  
Priority: Critical

---

## 1. Objective

Define all core TypeScript types and interfaces related to product configuration and UI state.

This module establishes the foundational data contracts used across state management, AI integration, and rendering.

No runtime logic is allowed in this module.

---

## 2. Scope

This module covers only:

- Product configuration types
- Material and variant types
- UI state interfaces
- History state types
- API-related config types
- Shared enums and unions

Out of scope:

- Zustand implementation
- Zod schemas
- Business logic
- UI components
- AI server actions

---

## 3. Deliverables

At completion, the project must:

- Have centralized, well-documented config types
- Avoid type duplication
- Enable strict type checking
- Support future extensibility
- Be usable across server and client

---

## 4. File Location

All types must be defined in:

src/types/config.ts

Optional (if separation is justified):

src/types/ui.ts  
src/types/api.ts

No other locations are allowed.

---

## 5. Core Type Definitions

The following types must be defined.

---

### 5.1 Material Types

Define supported material types as a union:

- plastic
- metal
- wood
- fabric
- glass
- ceramic

Must be implemented using string literal unions or enums.

---

### 5.2 Product Configuration

Define ProductConfig interface including:

- color: string (hex)
- material: MaterialType
- roughness: number (0–1)
- metalness: number (0–1)
- variant: string
- options: Record<string, boolean>

All fields must be documented.

---

### 5.3 Partial Configuration

Define PartialProductConfig:

- Partial<ProductConfig>
- Used for AI and updates
- Must preserve type safety

---

### 5.4 UI State

Define UIState interface including:

- selectedPart: string | null
- hoveredPart: string | null
- panelOpen: 'config' | 'chat' | null
- isLoading: boolean
- error: string | null

---

### 5.5 History State

Define HistoryState including:

- past: ProductConfig[]
- present: ProductConfig
- future: ProductConfig[]

Support undo/redo patterns.

---

### 5.6 Store Contract

Define ConfigStore interface including:

- config: ProductConfig
- ui: UIState
- history: HistoryState
- action signatures (placeholders)

No implementations allowed.

---

## 6. Type Design Rules

All types must follow:

- No any
- No unknown (unless justified)
- No overly broad unions
- No duplication
- No implicit any
- Explicit nullability

Prefer:

interface for objects  
type for unions

---

## 7. Documentation Standards

Each exported type must include:

- JSDoc comment
- Field descriptions
- Usage notes (if needed)

Example:

/**

* Represents the current product configuration.
* Used by state store and renderer.
  */

---

## 8. Export Policy

All types must be exported explicitly.

Rules:

- No default exports
- No wildcard exports
- Named exports only

---

## 9. Future-Proofing

Types must anticipate:

- New materials
- New variants
- Multi-model support
- Collaboration features

Design must allow extension without breaking changes.

---

## 10. Implementation Steps

The engineer must:

1. Create config.ts
2. Define material types
3. Define ProductConfig
4. Define UIState
5. Define HistoryState
6. Define store interfaces
7. Add documentation
8. Verify imports

---

## 11. Validation Checklist

All must pass:

- tsc --noEmit passes
- No duplicate types
- No circular references
- All fields documented
- Used consistently

---

## 12. Risks

- Type drift
- Inconsistent naming
- Missing fields
- Over-generalization
- Breaking changes later

These must be avoided.

---

## 13. Completion Criteria

Module is complete only when:

- All core types defined
- Documentation added
- Imports validated
- No type errors

---

## 14. Handoff

After completion:

Proceed to:

Phase 2 — Module 2.2 (Zustand Store Implementation)
