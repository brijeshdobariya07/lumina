# Phase 1 — Module 1.4

## Root Layout & App Shell

Status: Not Started  
Phase: Foundation  
Module: 1.4  
Priority: Critical

---

## 1. Objective

Implement the global application layout and base app shell using React Server Components and Next.js App Router.

This module establishes the structural foundation for all pages, providers, metadata, and global UI.

No feature-specific UI is allowed in this module.

---

## 2. Scope

This module covers only:

- Root layout implementation
- Base HTML structure
- Global providers
- Metadata configuration
- Initial home page shell
- Error and loading boundaries (basic setup)

Out of scope:

- 3D canvas
- Chat interface
- State logic
- AI integration
- Configuration panels
- Feature-specific layouts

---

## 3. Deliverables

At completion, the project must:

- Have a valid root layout
- Render a working home page
- Support streaming and Suspense
- Use Server Components by default
- Provide consistent global structure
- Handle basic loading and error states

---

## 4. Required Files

The following files must be created or updated:

src/app/layout.tsx  
src/app/page.tsx  
src/app/loading.tsx  
src/app/error.tsx  
src/app/global-error.tsx

Optional (if required by design):

src/app/not-found.tsx

---

## 5. Technical Requirements

### 5.1 React Server Components

- layout.tsx must be a Server Component
- page.tsx must be a Server Component by default
- No "use client" in layout.tsx
- Client boundaries must not be introduced here

### 5.2 HTML Structure

layout.tsx must define:

- <html> element
- <head> metadata
- <body> wrapper
- Main content container

### 5.3 Metadata

Metadata must be configured using:

- Next.js Metadata API
- title
- description
- viewport
- icons (placeholder allowed)

---

## 6. Global Providers

If required, the following providers may be added:

- Theme provider (future-proofed)
- Font provider
- Analytics placeholder (disabled in dev)

Providers must:

- Be minimal
- Be documented
- Not introduce client boundaries unless required

---

## 7. Suspense & Streaming

The root layout and page must support:

- React Suspense boundaries
- Streaming-compatible structure
- Progressive rendering

Usage rules:

- Use <Suspense> only where necessary
- Provide lightweight fallback components
- No blocking data fetching

---

## 8. Error Handling

### 8.1 error.tsx

Must:

- Be a Client Component
- Display user-friendly message
- Provide retry mechanism
- Log error (console only in dev)

### 8.2 global-error.tsx

Must:

- Catch root-level failures
- Prevent white screen
- Provide recovery UI

---

## 9. Loading States

loading.tsx must:

- Be lightweight
- Render skeleton UI
- Avoid heavy logic
- Avoid client hooks

---

## 10. Base UI Layout

page.tsx must:

- Render main application shell
- Include placeholder containers for:

  - 3D Canvas
  - Chat Panel
  - Config Panel

- Use semantic HTML
- Be responsive-ready

No feature logic allowed.

---

## 11. Implementation Steps

The engineer must:

1. Create layout.tsx
2. Configure metadata
3. Create base page shell
4. Add loading fallback
5. Add error boundaries
6. Validate server/client boundaries
7. Verify streaming behavior

---

## 12. Validation Checklist

All must pass:

- App renders at /
- No hydration errors
- No "use client" in layout.tsx
- No runtime warnings
- loading.tsx works
- error.tsx works
- Build succeeds

---

## 13. Risks

- Accidental client boundary
- Improper metadata setup
- Heavy logic in layout
- Blocking data fetching
- Broken error handling

These must be avoided.

---

## 14. Completion Criteria

Module is complete only when:

- Layout follows RSC rules
- Page shell is stable
- Boundaries validated
- Documentation updated
- No console errors

---

## 15. Handoff

After completion:

Proceed to:

Phase 1 — Module 1.5 (Styling System & Tailwind Setup)
