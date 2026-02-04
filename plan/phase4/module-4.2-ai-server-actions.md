# Phase 4 — Module 4.2

## AI Server Actions & Generation Pipeline

Status: Completed
Phase: AI Configuration Pipeline
Module: 4.2
Priority: Critical

---

## 1. Objective

Implement secure, scalable server-side actions that communicate with LLM providers and generate validated configuration
updates.

This module forms the core AI processing layer of Project Lumina.

No UI logic is allowed in this module.

---

## 2. Scope

This module covers only:

- Server Actions implementation
- LLM provider integration
- Prompt construction
- Schema-based output parsing
- Retry and fallback logic
- Provider abstraction (basic)

Out of scope:

- Chat UI
- Client-side hooks
- Streaming UI rendering
- Analytics
- Fine-tuning

---

## 3. Deliverables

At completion, the project must:

- Generate valid configuration updates from natural language
- Enforce schema validation
- Handle provider failures gracefully
- Support streaming and non-streaming modes
- Be provider-agnostic

---

## 4. File Location

All AI server logic must be implemented in:

src/lib/actions/ai.ts

Optional abstractions:

src/lib/ai/providers.ts  
src/lib/ai/prompts.ts

No other locations are allowed.

---

## 5. Server Action Rules

All AI actions must:

- Use "use server"
- Be stateless
- Be idempotent where possible
- Validate inputs
- Validate outputs
- Never expose API keys

No direct client calls allowed.

---

## 6. Provider Integration

The system must support:

Primary:

- Anthropic (Claude)

Secondary (future):

- OpenAI
- Other providers

Integration must use:

- Vercel AI SDK (preferred)
- Provider SDKs (if required)

No custom HTTP clients unless justified.

---

## 7. Prompt Engineering

The system must define:

- System prompt
- Developer prompt
- User prompt template

Rules:

- Prompts must be deterministic
- No conversational fluff
- No hidden instructions
- Explicit output format

Prompts must be versioned.

---

## 8. Generation Modes

The system must support:

### 8.1 Standard Generation

- Single request/response
- Full config output
- Blocking execution

### 8.2 Streaming Generation

- Partial updates
- Incremental parsing
- Backpressure handling

Both modes must use schema validation.

---

## 9. Schema-Based Parsing

All AI outputs must:

- Be parsed with Zod schemas
- Reject invalid fields
- Reject extra fields
- Normalize values

No raw JSON parsing allowed.

---

## 10. Retry & Fallback Logic

The system must implement:

- Automatic retries (max 2)
- Exponential backoff
- Fallback provider (optional)
- Timeout handling

No infinite retries.

---

## 11. Context Management

The server action must manage:

- Current configuration
- User intent
- Conversation context (minimal)
- Token limits

Rules:

- Truncate safely
- Avoid prompt bloat
- Avoid leaking history

---

## 12. Rate Limiting Integration

AI actions must integrate with:

- Existing rate limiter
- Per-IP limits
- Per-session limits (future)

Requests exceeding limits must fail gracefully.

---

## 13. Error Handling

The system must:

- Classify errors (network, provider, validation)
- Return user-safe messages
- Log detailed errors in dev
- Mask sensitive data

No raw stack traces to client.

---

## 14. Security Requirements

The system must prevent:

- Prompt injection
- Data exfiltration
- Arbitrary code generation
- System prompt leakage

Use:

- Strict prompt templates
- Output validation
- Input sanitization

---

## 15. Performance Requirements

AI actions must:

- Minimize latency
- Cache prompts where safe
- Avoid redundant calls
- Respect token budgets

Target: < 2s median response (non-streaming)

---

## 16. Documentation Standards

All server actions must include:

- Purpose
- Input schema
- Output schema
- Failure modes
- Example calls

JSDoc required.

---

## 17. Implementation Steps

The engineer must:

1. Setup server action file
2. Integrate provider SDK
3. Define prompt templates
4. Implement schema parsing
5. Add retry logic
6. Add streaming support
7. Integrate rate limiting
8. Add error mapping
9. Document APIs

---

## 18. Validation Checklist

All must pass:

- Valid outputs generated
- Invalid outputs rejected
- Retries work
- Rate limiting enforced
- No secrets leaked
- No uncaught errors

---

## 19. Risks

- Prompt drift
- Cost explosion
- Invalid outputs
- Latency spikes
- Security vulnerabilities

These must be avoided.

---

## 20. Completion Criteria

Module is complete only when:

- AI generation stable
- Validation enforced
- Errors handled
- Documentation updated

---

## 21. Handoff

After completion:

Proceed to:

Phase 4 — Module 4.3 (Streaming Integration & Incremental Updates)
