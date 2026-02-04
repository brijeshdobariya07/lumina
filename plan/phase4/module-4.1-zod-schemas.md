# Phase 4 — Module 4.1

## Zod Schemas & AI Configuration Types

Status: Not Started  
Phase: AI Configuration Pipeline  
Module: 4.1  
Priority: Critical

---

## 1. Objective

Define all Zod schemas for validating AI-generated configurations and user inputs.

This module establishes the runtime data contracts that protect the system from invalid, unsafe, or inconsistent AI
outputs.

No AI calls or server actions are allowed in this module.

---

## 2. Scope

This module covers only:

- Zod schema definitions
- Runtime validation rules
- AI output schemas
- Partial update schemas
- Input validation schemas
- Shared validation utilities

Out of scope:

- AI server actions
- UI logic
- Zustand logic
- Networking
- Streaming logic

---

## 3. Deliverables

At completion, the project must:

- Validate all configuration data at runtime
- Prevent invalid AI outputs
- Support partial updates
- Provide meaningful error messages
- Be reusable across server and client

---

## 4. File Location

All schemas must be implemented in:

src/lib/schemas/config.ts  
src/lib/schemas/ai-response.ts

Optional helpers:

src/lib/schemas/common.ts

No other locations are allowed.

---

## 5. Schema Design Principles

All schemas must follow:

- Schema-first design
- Strict validation
- Explicit constraints
- No implicit coercion (unless justified)
- Clear error messages

Rules:

- Never trust AI output
- Never trust URL input
- Never trust user input

All external data must be validated.

---

## 6. Core Configuration Schema

A ConfigSchema must be defined matching Phase 2.1 types.

Fields must include:

- color: string (valid hex)
- material: enum (supported materials)
- roughness: number (0–1)
- metalness: number (0–1)
- variant: string (optional)
- options: record<boolean> (optional)

All fields must include .describe() metadata.

---

## 7. Partial Configuration Schema

A PartialConfigSchema must be defined:

- Based on ConfigSchema.partial()
- Used for AI incremental updates
- Must preserve constraints
- Must not weaken validation

No custom partial logic allowed.

---

## 8. AI Response Schema

An AIResponseSchema must be defined for:

- Full responses
- Streaming chunks
- Error responses

Must include:

- config: PartialConfigSchema
- confidence (optional, future)
- warnings (optional)

Must be extensible.

---

## 9. Input Validation Schema

Schemas must be defined for:

- Chat input
- Prompt input
- Query parameters (shared use)

Rules:

- Max length enforced
- No empty strings
- No control characters
- No unsafe payloads

---

## 10. Normalization Rules

Schemas must normalize:

- Color casing (uppercase/lowercase)
- Trim whitespace
- Clamp numeric ranges
- Remove unknown keys

Normalization must be explicit.

---

## 11. Error Formatting

Validation errors must:

- Be human-readable
- Be structured
- Support logging
- Hide internal details in production

A helper formatter must be provided.

---

## 12. Type Inference

All schemas must export:

- z.infer types
- Named type aliases
- Shared interfaces

Rules:

- Types must match Phase 2.1
- No duplicate type definitions
- No manual type drift

---

## 13. Security Requirements

Schemas must prevent:

- Prototype pollution
- Excessive nesting
- Large payload attacks
- Unexpected objects

Use:

.strict()  
.catchall(z.never())

Where appropriate.

---

## 14. Performance Requirements

Validation must:

- Avoid deep recursion
- Avoid unnecessary parsing
- Cache reusable schemas
- Be fast under load

No heavy transforms.

---

## 15. Documentation Standards

Each exported schema must include:

- Purpose
- Usage context
- Example input
- Example error

JSDoc required.

---

## 16. Implementation Steps

The engineer must:

1. Review Phase 2.1 types
2. Design ConfigSchema
3. Define PartialConfigSchema
4. Define AIResponseSchema
5. Define input schemas
6. Add normalization logic
7. Add error formatter
8. Export inferred types
9. Document all schemas

---

## 17. Validation Checklist

All must pass:

- Invalid data rejected
- Valid data accepted
- Partial updates work
- Error messages clear
- Types inferred correctly
- No runtime crashes

---

## 18. Risks

- Weak validation
- Type drift
- Over-permissive schemas
- Poor error messages
- Performance slowdown

These must be avoided.

---

## 19. Completion Criteria

Module is complete only when:

- All schemas implemented
- All inputs validated
- Types aligned
- Documentation updated

---

## 20. Handoff

After completion:

Proceed to:

Phase 4 — Module 4.2 (AI Server Actions & Generation Pipeline)
