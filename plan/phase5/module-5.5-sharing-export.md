# Phase 5 — Module 5.5

## Sharing & Export System

Status: Completed
Phase: UI & Interaction Layer
Module: 5.5
Priority: High

### Implementation Notes

**Files Created:**
- `src/lib/utils/export.ts` - Export/import utilities, local persistence, clipboard, file download
- `src/lib/utils/screenshot.ts` - WebGL canvas capture with scaling support
- `src/components/features/sharing/SharePanel.tsx` - Main share panel with all features
- `src/components/features/sharing/ExportButton.tsx` - JSON export button with toast feedback
- `src/components/features/sharing/ScreenshotButton.tsx` - Screenshot capture button with loading state
- `src/components/features/sharing/ImportDialog.tsx` - Import dialog with preview and confirmation
- `src/components/features/sharing/index.ts` - Centralized exports

**Features Implemented:**
1. **Shareable Links** - Uses Phase 2.5 URL sync, canonical URLs, copy button
2. **JSON Export** - Versioned format (v1.0), timestamped filenames, validated via Zod
3. **JSON Import** - Zod validation, preview with diff, confirmation required
4. **Screenshot Capture** - WebGL canvas capture, 1x-4x resolution, PNG download
5. **Local Saves** - localStorage with named slots, max 20 saves, quota handling
6. **Clipboard** - Clipboard API with execCommand fallback, visual confirmation

**Architecture Integration:**
- Zustand store via `selectConfig` and `applyConfig`
- URL sync via `useShareableUrl` hook
- Zod validation via `ConfigSchema` and custom `ExportSchema`
- Toast feedback via `useToast` hook
- History system preserved (imports create undo points)

**Validation:**
- TypeScript: Passes
- ESLint: Passes
- Build: Compiles successfully

---

## 1. Objective

Implement a robust system that allows users to share, export, and preserve their product configurations.

This module enables collaboration, promotion, and long-term usability.

No social network integrations are allowed in this module.

---

## 2. Scope

This module covers only:

- Shareable URL generation
- Configuration export (JSON)
- Screenshot capture
- Download utilities
- Copy-to-clipboard tools
- Basic save/restore (local)

Out of scope:

- Cloud accounts
- Team collaboration
- Social media APIs
- Public galleries
- Monetization features

---

## 3. Deliverables

At completion, the project must:

- Generate stable share links
- Export/import configurations
- Capture high-quality screenshots
- Save configs locally
- Restore reliably

---

## 4. File Location

All sharing and export code must be implemented in:

src/components/features/sharing/SharePanel.tsx  
src/components/features/sharing/ExportButton.tsx  
src/components/features/sharing/ScreenshotButton.tsx  
src/components/features/sharing/ImportDialog.tsx

Optional helpers:

src/lib/utils/export.ts  
src/lib/utils/screenshot.ts

No other locations are allowed.

---

## 5. Shareable Links

The system must:

- Use URL sync (Phase 2.5)
- Generate canonical links
- Validate before sharing
- Support copy/share buttons

Rules:

- No tracking params
- No shortlinks
- Human-readable when possible

---

## 6. Configuration Export

Export format must be:

- JSON
- Versioned
- Validated via Zod
- Backward-compatible

Example:

{
"version": "1.0",
"config": { ... }
}

---

## 7. Import System

The import system must:

- Validate schema
- Handle version upgrades
- Reject unsafe files
- Preview changes
- Require confirmation

No blind imports.

---

## 8. Screenshot Capture

Screenshot system must:

- Capture WebGL canvas
- Support high resolution (2x–4x)
- Include transparent background (optional)
- Avoid UI overlays (optional)

Must use:

- WebGL readPixels or
- Three.js renderer capture

No third-party screenshot libs.

---

## 9. Local Persistence

The system must support:

- localStorage saving
- IndexedDB (optional)
- Multiple named saves
- Safe overwrite

Rules:

- Storage limit awareness
- Graceful quota handling

---

## 10. Clipboard Integration

Copy tools must:

- Use Clipboard API
- Fallback gracefully
- Confirm success visually

No silent failures.

---

## 11. State Integration

Sharing system must integrate with:

- Zustand store
- URL sync
- History system
- Validation layer

All exports must be validated.

---

## 12. Error Handling

Sharing errors must:

- Show clear message
- Provide retry option
- Preserve user data
- Avoid data loss

No crashes.

---

## 13. Accessibility

Sharing features must:

- Be keyboard accessible
- Have labels
- Support screen readers
- Provide focus management

WCAG AA baseline.

---

## 14. Performance Requirements

Sharing features must:

- Not block rendering
- Perform async exports
- Avoid memory spikes
- Cleanup resources

Target: < 500ms per operation.

---

## 15. Documentation Standards

All sharing components must include:

- Usage instructions
- Data formats
- Security notes
- Edge cases

JSDoc required.

---

## 16. Implementation Steps

The engineer must:

1. Implement share panel
2. Add export utilities
3. Add import dialog
4. Implement screenshot logic
5. Add local saves
6. Add clipboard support
7. Integrate validation
8. Test all flows
9. Document usage

---

## 17. Validation Checklist

All must pass:

- Links work
- Exports valid
- Imports safe
- Screenshots correct
- Local saves persist
- No console warnings

---

## 18. Risks

- Data corruption
- Version incompatibility
- Large file sizes
- Screenshot bugs
- Privacy leaks

These must be avoided.

---

## 19. Completion Criteria

Module is complete only when:

- All sharing flows work
- Data integrity verified
- UX stable
- Documentation updated

---

## 20. Handoff

After completion:

Proceed to:

Phase 6 — Module 6.1 (Unit Testing & Test Infrastructure)
