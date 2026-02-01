# Phase 2 — Module 2.5

## URL State Synchronization (nuqs Integration)

Status: Complete  
Phase: State Architecture  
Module: 2.5  
Priority: High

---

## 1. Objective

Implement synchronization between application state and browser URL parameters using nuqs.

This module enables configuration persistence, deep-linking, and sharing.

No UI logic is allowed in this module.

---

## 2. Scope

This module covers only:

- URL query parameter mapping
- State ↔ URL synchronization
- Initialization from URL
- Debounced updates
- Shareable link generation
- URL parsing and validation

Out of scope:

- Server-side persistence
- Database storage
- Collaboration features
- UI sharing buttons
- Analytics

---

## 3. Deliverables

At completion, the project must:

- Reflect config changes in URL
- Restore state from URL on load
- Support manual URL editing
- Prevent invalid URL states
- Maintain performance

---

## 4. File Location

All logic must be implemented in:

src/lib/hooks/use-url-state.ts

Optional helpers (if justified):

src/lib/utils/url.ts

No other locations are allowed.

---

## 5. URL Parameter Schema

The following parameters must be supported:

Configuration:

- color → hex value (without #)
- material → MaterialType
- roughness → number (0–1)
- metalness → number (0–1)
- variant → string
- options → encoded boolean map

View (future-proofed):

- view → string
- zoom → number

Reserved:

- share → token (future use)

---

## 6. Encoding Rules

All URL values must:

- Be URL-safe
- Be human-readable when possible
- Avoid base64 unless required
- Avoid JSON blobs in query

Options encoding:

Example:
options=led:on,wifi:off,gps:on

---

## 7. Parsing & Validation

All incoming URL parameters must:

- Be parsed safely
- Be type-checked
- Be range-validated
- Fallback to defaults if invalid
- Never crash the app

Validation must use Zod where applicable.

---

## 8. Synchronization Strategy

Synchronization must follow:

Initial Load:

1. Read URL
2. Validate params
3. Merge with defaults
4. Initialize store

Runtime Updates:

1. Store changes
2. Debounce
3. Update URL
4. Replace history entry

No infinite loops allowed.

---

## 9. Debouncing Rules

URL updates must:

- Be debounced (default: 300ms)
- Cancel on unmount
- Batch multiple changes

No immediate push on every keystroke.

---

## 10. History Behavior

URL updates must:

- Use replaceState for minor changes
- Use pushState for major changes (optional)
- Avoid polluting history

Default: replaceState

---

## 11. Integration Points

The hook must integrate with:

- Zustand store
- Config selectors
- History system
- AI updates

Rules:

- AI batch updates → single URL update
- Undo/redo → sync URL
- Reset → clear params

---

## 12. Error Handling

The URL sync system must:

- Catch parsing errors
- Log in dev only
- Reset safely on corruption
- Never block rendering

---

## 13. Performance Requirements

The system must:

- Avoid excessive rerenders
- Avoid layout thrashing
- Minimize router updates
- Work under rapid changes

No noticeable lag allowed.

---

## 14. Documentation Standards

The hook must include:

- Usage examples
- Parameter mapping table
- Edge case notes

JSDoc required.

---

## 15. Implementation Steps

The engineer must:

1. Install nuqs
2. Define param schema
3. Create parsing utilities
4. Implement useUrlState hook
5. Add debouncing
6. Integrate with store
7. Test manual URLs
8. Document behavior

---

## 16. Validation Checklist

All must pass:

- URL updates on config change
- Reload restores state
- Invalid params handled
- No sync loops
- Performance acceptable
- No console errors

---

## 17. Risks

- Infinite sync loops
- Invalid URL states
- Performance degradation
- Broken history behavior
- User confusion

These must be avoided.

---

## 18. Completion Criteria

Module is complete only when:

- URL reflects state correctly
- Restore works reliably
- Validation implemented
- Documentation updated

---

## 19. Handoff

After completion:

Proceed to:

Phase 3 — Module 3.1 (Canvas & R3F Setup)
