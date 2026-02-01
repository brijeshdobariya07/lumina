# Phase 2 — Module 2.2

## Zustand Store Implementation

Status: Not Started  
Phase: State Architecture  
Module: 2.2  
Priority: Critical

---

## 1. Objective

Implement the centralized client-side state management system using Zustand.

This module provides predictable, type-safe state handling for configuration, UI state, and history.

No business logic outside state management is allowed in this module.

---

## 2. Scope

This module covers only:

- Zustand store creation
- State initialization
- Action implementations
- History integration
- Selector-ready structure
- DevTools integration (dev only)

Out of scope:

- URL synchronization
- Zod validation
- AI logic
- UI components
- Server-side state

---

## 3. Deliverables

At completion, the project must:

- Have a fully functional Zustand store
- Support immutable updates
- Support undo/redo
- Be strongly typed
- Be optimized for React subscriptions
- Be ready for selector usage

---

## 4. File Location

All code must be implemented in:

src/lib/store/config-store.ts

Optional:

src/lib/store/middleware.ts (only if justified)

No other locations are allowed.

---

## 5. State Structure

The store must include the following slices:

---

### 5.1 Configuration Slice

Must include:

- config: ProductConfig

Fields from Phase 2 Module 2.1 must be used exactly.

---

### 5.2 UI Slice

Must include:

- ui: UIState

No duplication allowed.

---

### 5.3 History Slice

Must include:

- history: HistoryState

Must support undo/redo operations.

---

## 6. Initial State

The initial state must:

- Match default configuration
- Be fully typed
- Be centralized
- Be easily resettable

Defaults must be documented.

---

## 7. Actions

The following actions must be implemented.

---

### 7.1 Configuration Actions

Must include:

- setColor(color: string)
- setMaterial(material: MaterialType)
- setRoughness(value: number)
- setMetalness(value: number)
- setVariant(variant: string)
- toggleOption(option: string)
- applyConfig(partial: PartialProductConfig)

All actions must:

- Preserve immutability
- Push to history
- Validate inputs (lightweight)

---

### 7.2 UI Actions

Must include:

- selectPart(part: string | null)
- hoverPart(part: string | null)
- togglePanel(panel: 'config' | 'chat' | null)
- setLoading(value: boolean)
- setError(message: string | null)

---

### 7.3 History Actions

Must include:

- undo()
- redo()
- canUndo()
- canRedo()
- clearHistory()

---

## 8. History Behavior

The history system must:

- Store snapshots of ProductConfig
- Limit maximum size (configurable constant)
- Prevent duplicate consecutive states
- Support branching after undo
- Be memory-safe

---

## 9. Middleware

The store must use:

- subscribeWithSelector

Optional (dev only):

- Zustand DevTools

DevTools must be disabled in production.

---

## 10. Performance Requirements

The store must:

- Avoid unnecessary re-renders
- Use selectors
- Avoid deep cloning
- Use functional updates

No inline object recreation in setters.

---

## 11. Error Handling

The store must:

- Never throw uncaught errors
- Validate numeric ranges
- Fallback to safe defaults
- Log in dev only

---

## 12. Type Safety

All state and actions must:

- Use interfaces from Phase 2.1
- Have explicit return types
- Avoid implicit any
- Avoid unsafe casts

---

## 13. Implementation Steps

The engineer must:

1. Import core types
2. Setup Zustand with middleware
3. Define initial state
4. Implement slices
5. Implement history
6. Add DevTools (dev only)
7. Export hook
8. Document actions

---

## 14. Validation Checklist

All must pass:

- Store initializes correctly
- All actions work
- Undo/redo works
- No runtime warnings
- No type errors
- DevTools works in dev

---

## 15. Risks

- State mutation
- History corruption
- Performance regressions
- Memory leaks
- Type drift

These must be avoided.

---

## 16. Completion Criteria

Module is complete only when:

- Store is fully functional
- All actions tested manually
- Types validated
- Documentation updated

---

## 17. Handoff

After completion:

Proceed to:

Phase 2 — Module 2.3 (Selectors & Memoization)
