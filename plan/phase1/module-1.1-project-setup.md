# Phase 1 — Module 1.1

## Project Setup

Status: Not Started  
Phase: Foundation  
Module: 1.1  
Priority: Critical

---

## 1. Objective

Create the base Next.js project with App Router and TypeScript, aligned with Project Lumina architecture.

This module establishes the technical foundation.

No feature development is allowed in this module.

---

## 2. Scope

This module covers only:

- Project initialization
- Dependency setup
- Configuration files
- Base structure
- Build verification

Out of scope:

- UI features
- State logic
- 3D rendering
- AI integration
- Styling system (handled in Module 1.5)

---

## 3. Deliverables

At completion, the project must:

- Build successfully
- Run locally
- Use App Router
- Use TypeScript strict
- Have correct folder base
- Contain no placeholder code

---

## 4. Technical Requirements

### 4.1 Framework

- Next.js (latest stable)
- App Router enabled
- No Pages Router

### 4.2 Language

- TypeScript
- Strict mode enabled

### 4.3 Package Manager

- pnpm (preferred)
- npm allowed if required

### 4.4 Node

- Node.js ≥ 20

---

## 5. Directory Structure (Initial)

After this module, project must contain:

    src/
    app/
    layout.tsx
    page.tsx
    components/
    lib/
    types/
    styles/
    public/

Empty folders must be created.

---

## 6. Required Files

Must be created and configured:

- package.json
- tsconfig.json
- next.config.js
- .gitignore
- README.md

---

## 7. Configuration Rules

### 7.1 TypeScript

Must enable:

- strict
- noImplicitAny
- noUncheckedIndexedAccess
- exactOptionalPropertyTypes

### 7.2 Next.js

- App Router only
- No experimental flags
- Production build enabled

---

## 8. Implementation Steps

The engineer must:

1. Recommend exact initialization command
2. Explain project structure
3. Provide final configs
4. Verify build command
5. Confirm dev server works

---

## 9. Validation Checklist

All must pass:

- `pnpm dev` runs
- `pnpm build` succeeds
- No TypeScript errors
- No ESLint errors
- No unused deps

---

## 10. Risks

- Wrong router
- Wrong TS config
- Old Next.js version
- Missing folders

These must be avoided.

---

## 11. Completion Criteria

Module is complete only when:

- All deliverables exist
- Validation passes
- Documentation updated

---

## 12. Handoff

After completion:

Proceed to:

Phase 1 — Module 1.2 (Tooling)
