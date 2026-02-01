# Phase 1 — Module 1.3

## Folder Structure Implementation

Status: Not Started  
Phase: Foundation  
Module: 1.3  
Priority: Critical

---

## 1. Objective

Establish the complete base folder structure for Project Lumina according to the official architecture specification.

This module ensures long-term scalability, clean separation of concerns, and predictable imports.

No feature development is allowed in this module.

---

## 2. Scope

This module covers only:

- Creation of directory hierarchy
- Verification of architectural boundaries
- Setup of absolute imports
- Base path aliases
- Enforcement of dependency rules

Out of scope:

- Business logic
- UI implementation
- State management logic
- 3D rendering logic
- AI integration

---

## 3. Deliverables

At completion, the project must:

- Contain all required directories
- Follow approved hierarchy
- Support absolute imports
- Prevent circular dependencies
- Have documented boundaries

---

## 4. Required Directory Structure

The following structure must exist after completion:

src/
app/
api/
components/
canvas/
dom/
features/
configurator/
ai-chat/
sharing/
lib/
actions/
schemas/
store/
hooks/
utils/
types/
styles/
tests/
e2e/
components/
visual/
public/
models/
textures/
environments/

All directories must be created, even if empty.

---

## 5. Import Path Configuration

Absolute imports must be enabled using:

- @/* mapped to src/*
- @/components/* mapped to src/components/*
- @/lib/* mapped to src/lib/*
- @/types/* mapped to src/types/*

Configuration must be applied in:

- tsconfig.json
- next.config.js (if required)

---

## 6. Dependency Direction Rules

Imports must follow this direction strictly:

app/
↓
components/ lib/actions/
↓ ↓
lib/hooks/ lib/store/ lib/schemas/
↓ ↓ ↓
lib/utils/
↓
types/

Rules:

- Upward imports are forbidden
- Cross-layer imports are forbidden
- utils may only import from types
- types may not import from any project files

Violations are not allowed.

---

## 7. Index File Policy

Barrel exports are prohibited in performance-critical paths.

Rules:

- No export * from "./..."
- Prefer direct imports
- Index files allowed only for type grouping

---

## 8. Placeholder Files

To preserve empty directories in version control:

Each empty folder must contain:

.gitkeep

or

README.md (if explanation is needed)

No folder may be removed due to emptiness.

---

## 9. Base Files

The following placeholder files must be created:

src/components/README.md  
src/lib/README.md  
src/types/README.md  
tests/README.md

These must briefly describe folder purpose.

---

## 10. Implementation Steps

The engineer must:

1. Create all directories
2. Add placeholder files
3. Configure path aliases
4. Validate imports
5. Document structure
6. Verify build succeeds

---

## 11. Validation Checklist

All must pass:

- All folders exist
- No missing directories
- Absolute imports work
- TypeScript resolves paths
- Build succeeds
- No circular imports

---

## 12. Risks

- Missing directories
- Incorrect aliases
- Broken imports
- Improper layering
- Future refactor cost

These must be avoided.

---

## 13. Completion Criteria

Module is complete only when:

- Structure matches spec
- Imports validated
- Documentation added
- No boundary violations

---

## 14. Handoff

After completion:

Proceed to:

Phase 1 — Module 1.4 (Root Layout & App Shell)
