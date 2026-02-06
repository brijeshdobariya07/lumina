# Phase 5 — Module 5.6

## System Wiring & End-to-End Integration

Status: Not Started  
Phase: UI & Interaction Layer (Integration Extension)  
Module: 5.6  
Priority: Critical

---

## 1. Objective

Connect all major subsystems of Project Lumina into a unified, end-to-end functional product.

This module establishes full data flow between UI, AI, state management, and 3D rendering.

No new standalone features are allowed in this module.

---

## 2. Scope

This module covers only:

- UI ↔ AI integration
- UI ↔ State integration
- AI ↔ Validation ↔ Store wiring
- Store ↔ 3D binding
- History ↔ UI synchronization
- URL ↔ UI synchronization
- Error ↔ Feedback integration

Out of scope:

- New UI features
- New AI capabilities
- Performance optimizations
- Visual redesigns
- Deployment

---

## 3. Deliverables

At completion, the project must:

- Allow chat to control 3D product
- Allow manual controls to update AI context
- Maintain state consistency everywhere
- Support undo/redo globally
- Synchronize URL with UI and model
- Provide unified error feedback

---

## 4. File Location

Integration logic must be implemented in:

src/app/page.tsx  
src/app/layout.tsx

Primary integration hooks:

src/lib/integration/use-ai-bridge.ts  
src/lib/integration/use-config-sync.ts  
src/lib/integration/use-history-sync.ts

No ad-hoc wiring allowed elsewhere.

---

## 5. System Data Flow

All system interactions must follow:

User Input  
→ UI Layer  
→ AI Pipeline (4.x)  
→ Validation (4.4)  
→ Store (2.x)  
→ History (2.4)  
→ 3D Engine (3.x)  
→ UI Feedback (5.3)

Reverse flow (manual edits):

UI Controls  
→ Store  
→ History  
→ URL  
→ AI Context Update  
→ UI

No bypass paths allowed.

---

## 6. Chat → AI → Store Integration

Chat must:

- Send user prompt to AI action
- Receive streaming output
- Validate each chunk
- Apply partial configs
- Finalize update

Rules:

- Use centralized bridge hook
- Support cancelation
- Preserve history batching
- Handle errors gracefully

---

## 7. Config Panel → Store → 3D Integration

Config panel must:

- Dispatch typed store actions
- Trigger history snapshots
- Update materials/models
- Sync URL
- Update AI context

No direct 3D mutations allowed.

---

## 8. Store → 3D Binding

3D components must:

- Subscribe via selectors
- React to config changes
- Update materials dynamically
- Update variants/models
- Avoid full remounts

All visual updates must originate from store.

---

## 9. AI Context Synchronization

The system must:

- Maintain minimal AI context
- Include latest config
- Include last user intent
- Exclude internal data
- Truncate safely

Context must update on:

- Manual edits
- Undo/redo
- URL restores

---

## 10. History ↔ UI Integration

Undo/redo must:

- Update UI controls
- Update 3D view
- Update URL
- Update AI context

Rules:

- No stale UI state
- No duplicated snapshots

---

## 11. URL ↔ UI ↔ Store Integration

URL sync must:

- Restore UI controls
- Restore 3D state
- Restore history base
- Initialize AI context

Rules:

- One-time init on load
- No infinite loops
- Priority: URL → Store → UI

---

## 12. Error ↔ Feedback Wiring

Errors from:

- AI
- Validation
- Network
- Store

Must:

- Pass through error handler (4.5)
- Trigger overlays/toasts (5.3)
- Preserve user data

No silent failures.

---

## 13. Initialization Sequence

On app load:

1. Read URL
2. Validate config
3. Initialize store
4. Setup history base
5. Setup AI context
6. Mount 3D
7. Mount UI panels
8. Enable interactions

No race conditions allowed.

---

## 14. Concurrency Management

The system must prevent:

- AI + manual edit conflicts
- Double updates
- Race conditions
- Overlapping streams

Rules:

- Lock per active AI job
- Cancel on manual override
- Serialize mutations

---

## 15. State Ownership Rules

Single source of truth:

Zustand Store

Rules:

- UI never owns config
- AI never owns config
- URL never owns config
- 3D never owns config

All read from store.

---

## 16. Performance Requirements

Integration must:

- Avoid cascading re-renders
- Batch updates
- Debounce expensive ops
- Remain responsive

Target: < 20ms integration latency.

---

## 17. Debugging & Dev Tools

Dev mode must provide:

- Integration logger
- Flow visualizer (basic)
- State snapshots
- Stream inspector

Must be removable in prod.

---

## 18. Documentation Standards

Integration code must include:

- Flow diagrams
- Data ownership notes
- Race-condition handling notes
- Recovery paths

JSDoc required.

---

## 19. Implementation Steps

The engineer must:

1. Create integration hooks
2. Wire chat to AI bridge
3. Wire config panel to store
4. Bind store to 3D
5. Connect history + URL
6. Sync AI context
7. Integrate error feedback
8. Test all flows
9. Document wiring

---

## 20. Validation Checklist

All must pass:

- Chat updates model
- Sliders update model
- Undo works globally
- URL restores state
- Errors visible
- No desync
- No race bugs

---

## 21. Risks

- Circular updates
- Hidden bypasses
- Race conditions
- State drift
- Debug complexity

These must be avoided.

---

## 22. Completion Criteria

Module is complete only when:

- Full end-to-end flow works
- No manual wiring hacks
- All systems synchronized
- Documentation updated

---

## 23. Handoff

After completion:

Proceed to:

Phase 6 — Module 6.1 (Unit Testing & Test Infrastructure)

---

## 24. Implementation Notes

Status: **Complete**

### Files Created

| File | Purpose |
|------|---------|
| `src/lib/integration/use-ai-bridge.ts` | Central AI bridge with concurrency lock, context tracking, error routing |
| `src/lib/integration/use-config-sync.ts` | Config sync: URL ↔ Store + change notifications + dev logging |
| `src/lib/integration/use-history-sync.ts` | History sync: undo/redo detection + cross-system notification |
| `src/lib/integration/index.ts` | Centralized exports for all integration hooks |
| `src/app/providers.tsx` | Client provider wrapper (NuqsAdapter + FeedbackProvider + UI containers) |
| `src/app/configurator.tsx` | Main integration component wiring all subsystems |

### Files Modified

| File | Changes |
|------|---------|
| `src/app/layout.tsx` | Added `Providers` wrapper around `{children}` |
| `src/app/page.tsx` | Replaced placeholders with `Configurator` client component |

### Integration Flows Implemented

1. **Chat → AI → Store → 3D**: useAIBridge wraps useAIStream with lock, applies via store
2. **Config Panel → Store → History → URL**: useConfigSync activates useUrlStateSync
3. **Undo/Redo → All Systems**: useHistorySync detects changes, cancels AI if active
4. **Mesh Click → Store**: ConfiguratorCanvas → handleMeshClick → selectPart
5. **Error → Toast**: AI errors route to showToast via onError callback
6. **Manual Edit → Cancel AI**: notifyManualEdit cancels active AI stream

### Validation Results

- TypeScript: 0 errors
- ESLint: 0 errors, 0 warnings
- Build: Compiled successfully (Next.js 16.1.6 Turbopack)
