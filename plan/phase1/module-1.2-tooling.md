# Phase 1 — Module 1.2

## Tooling & Code Quality Setup

Status: Not Started  
Phase: Foundation  
Module: 1.2  
Priority: Critical

---

## 1. Objective

Establish a professional-grade development environment with strict linting, formatting, and type-checking.

This module ensures code consistency, maintainability, and early error detection.

No feature development is allowed in this module.

---

## 2. Scope

This module covers only:

- ESLint configuration
- Prettier configuration
- TypeScript strict enforcement
- Editor support
- Git hooks (optional, if lightweight)

Out of scope:

- Application logic
- UI components
- State management
- Styling system

---

## 3. Deliverables

At completion, the project must:

- Enforce lint rules on save and build
- Enforce formatting rules
- Prevent unsafe TypeScript patterns
- Provide consistent developer experience
- Fail builds on critical violations

---

## 4. Technical Requirements

### 4.1 Linting

- ESLint with Next.js integration
- TypeScript-aware rules
- React hooks rules
- No deprecated rules

### 4.2 Formatting

- Prettier
- Unified formatting across project
- No conflicts with ESLint

### 4.3 Type Checking

- Strict TypeScript settings
- Separate typecheck script

### 4.4 Git Hooks (Optional)

- Husky (only if minimal)
- Lint-staged (only if justified)

---

## 5. Required Files

Must be created or updated:

.eslintrc.json OR eslint.config.js  
.prettierrc  
.prettierignore  
.editorconfig  
package.json (scripts section)  
tsconfig.json (verify strictness)

Optional:

.husky/  
lint-staged.config.js

---

## 6. Rule Sets

### 6.1 ESLint Must Enforce

Mandatory rules:

- no-unused-vars
- no-console (production)
- no-any
- no-shadow
- prefer-const
- react-hooks/exhaustive-deps
- @typescript-eslint/consistent-type-imports
- @typescript-eslint/no-explicit-any
- @typescript-eslint/no-floating-promises

---

### 6.2 Prettier Rules

Must include:

- Semi: false
- Single quotes
- Trailing commas (es5)
- Print width: 80–100
- Tab width: 2
- LF endings

---

## 7. Scripts

package.json must include:

{
"scripts": {
"lint": "next lint",
"lint:fix": "next lint --fix",
"format": "prettier --write .",
"typecheck": "tsc --noEmit",
"check": "pnpm lint && pnpm typecheck"
}
}

---

## 8. Editor Support

Must support:

- VS Code
- IntelliJ-based IDEs

Provide recommended extensions:

- ESLint
- Prettier
- Tailwind IntelliSense (future)

---

## 9. Implementation Steps

The engineer must:

1. Install required dev dependencies
2. Configure ESLint
3. Configure Prettier
4. Resolve conflicts
5. Add scripts
6. Verify tooling works
7. Document usage

---

## 10. Validation Checklist

All must pass:

- pnpm lint passes
- pnpm format works
- pnpm typecheck passes
- No conflicting rules
- Auto-fix works

---

## 11. Risks

- ESLint/Prettier conflicts
- Overly permissive rules
- Disabled strictness
- Slow lint times

These must be avoided.

---

## 12. Completion Criteria

Module is complete only when:

- All tools configured
- All scripts working
- No blocking warnings
- Documentation updated

---

## 13. Handoff

After completion:

Proceed to:

Phase 1 — Module 1.3 (Folder Structure)
