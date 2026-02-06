# Lumina.ai — Session Context (claude.md)

## 1. Current Status
- Active phase: Phase 5 complete. Phase 6 next.
- Active module: None active. Module 5.6 finalized.
- Overall progress: Phases 1–5 complete. Phase 6 (QA & Deployment) not started.
- Build: Passes (`next build`, `tsc --noEmit`, `eslint src/`)
- No TODO/FIXME comments in codebase.

## 2. Completed Work (This Session)
- Module 5.6 (System Wiring & End-to-End Integration) fully implemented
- Created integration hooks: `use-ai-bridge.ts`, `use-config-sync.ts`, `use-history-sync.ts`
- Created `src/lib/integration/index.ts` (centralized exports)
- Created `src/app/providers.tsx` (NuqsAdapter + FeedbackProvider + UI containers)
- Created `src/app/configurator.tsx` (main integration component wiring all subsystems)
- Modified `src/app/layout.tsx` (wrapped children with `Providers`)
- Modified `src/app/page.tsx` (renders `Configurator` client component)
- Switched AI provider from Anthropic to Google Gemini (free tier)
- Installed `@ai-sdk/google` package
- Rewrote `src/lib/ai/providers.ts` for Google Gemini
- Fixed Gemini structured output schema incompatibility (`z.record()` not supported)
- Created `GeminiPartialConfigSchema` in `src/lib/actions/ai.ts` with array-based options

## 3. Key Decisions
- **AI Provider: Google Gemini** — Switched from Anthropic (paid) to Google Gemini 2.0 Flash (free tier). User could not afford Anthropic credits. Env var: `GOOGLE_GENERATIVE_AI_API_KEY`.
- **Gemini schema workaround** — `z.record(key, boolean)` replaced with `z.array(z.object({ key, enabled }))` for Gemini compatibility. `convertGeminiOutput()` maps back to `Record<string, boolean>`.
- **Master plan AI column outdated** — Master plan says "Anthropic/OpenAI" but actual provider is now Google Gemini.
- **ESLint no-console** — All `console.log` calls replaced with `console.warn`/`console.error`. Rule: `no-console: warn` (except warn/error allowed).
- **Module 5.6 added** — Not in original 5-module Phase 5 plan. Added as integration/wiring module.
- **`@ai-sdk/anthropic` still installed** — Package exists in dependencies but is unused. Could be removed.

## 4. Integration Notes
- **Connected**: Chat → AI Bridge → Store → 3D (full pipeline)
- **Connected**: Config Panel → Store → History → URL
- **Connected**: Undo/Redo → All Systems (via `useHistorySync`)
- **Connected**: Mesh Click → Store (`selectPart`/`hoverPart`)
- **Connected**: AI Errors → Toast feedback (via `onError` callback)
- **Connected**: Manual Edit → Cancel AI stream (`notifyManualEdit`)
- **Isolated**: No real GLTF model loaded yet (placeholder geometry in `ConfiguratorCanvas`)
- **Gap**: No rate limiting middleware (config constants exist in `providers.ts` but not enforced)
- **Gap**: `next.config.ts` is empty — no CSP headers, no optimizePackageImports, no custom config

## 5. Known Issues / Limitations
- **No GLTF product model** — 3D viewer uses placeholder geometry, no real product asset
- **Gemini options limitation** — AI cannot output `z.record()` directly; uses array-to-record conversion in `ai.ts`
- **No tests** — Zero test coverage across all phases (deferred to Phase 6)
- **No error boundary** — `app/error.tsx` and `app/global-error.tsx` not implemented
- **No loading.tsx** — Suspense fallback not implemented
- **`next.config.ts` empty** — No CSP headers, no performance optimizations configured
- **Unused dependency** — `@ai-sdk/anthropic` still in `package.json`

## 6. Deviations from Master Plan
- **Added Module 5.6** — System Wiring not in original Phase 5 scope (was 5 modules, now 6)
- **AI Provider changed** — Master plan says "Anthropic/OpenAI", actual is Google Gemini (`@ai-sdk/google`)
- **Environment variable changed** — `OPENAI_API_KEY` → `GOOGLE_GENERATIVE_AI_API_KEY`
- **No persistence layer** — Master plan mentions "Database, KV store" in Tier 1 state; none implemented
- **No middleware** — Rate limiting, CSP headers, auth middleware not implemented
- **Testing deferred** — Master plan requires tests per phase; all deferred to Phase 6

## 7. Current Focus
- **Next**: Phase 6 — Module 6.1 (Unit Testing & Test Infrastructure)
- **Do not touch**: Integration hooks (`src/lib/integration/`) — stable and wired
- **Do not touch**: AI schema workaround in `ai.ts` — working with Gemini
- **Do not touch**: Store, selectors, schemas — all stable from earlier phases

## 8. Next Actions
1. Begin Phase 6, Module 6.1 — Unit Testing & Test Infrastructure
2. Set up test framework (Vitest or Jest + RTL)
3. Write unit tests for: config store, selectors, schemas, AI actions
4. Add `app/error.tsx` and `app/global-error.tsx` error boundaries
5. Add `app/loading.tsx` Suspense fallback
6. Consider adding a real GLTF model to `public/models/`
7. Configure `next.config.ts` (CSP, optimizePackageImports for three/R3F/drei)
8. Remove unused `@ai-sdk/anthropic` dependency

## 9. Warnings for Future Sessions
- **`z.record()` breaks Gemini** — Never pass `z.record()` to `generateObject`/`streamObject` with Google Gemini. Use the `GeminiPartialConfigSchema` in `ai.ts`.
- **`exactOptionalPropertyTypes: true`** — TypeScript rejects `prop?: Type`. Always use `prop: Type | undefined`.
- **Zod v4 API** — Use `result.error.issues` not `result.error.errors`. `.strict()` rejects unknown keys. `z.enum()` needs tuple `[T, ...T[]]`.
- **ESLint** — `console.log` forbidden. Use `console.warn` or `console.error`.
- **Hooks with JSX** — Must use `.tsx` extension, not `.ts`.
- **`useEffect` returns** — Must return in all code paths. Use `if (!condition) return undefined`.
- **ColorPicker** — Use focus-based approach, not state sync in `useEffect` (ESLint setState-in-effect rule).
- **Ref cleanup** — Copy refs to local variables before cleanup: `const x = ref.current; return () => { x... }`.
- **Do not re-create integration hooks** — They exist and are fully wired in `src/lib/integration/`.
- **Do not switch AI provider again** — Gemini free tier is working. Schema workaround is in place.
- **Provider component** — `src/app/providers.tsx` is the single client boundary wrapper. Do not add providers elsewhere.
- **Selectors** — Use `useShallow` from zustand for object selectors to prevent unnecessary re-renders.
- **Component pattern** — All client components need `'use client'`, memoize with `memo()` and set `.displayName`.

## 10. Key File Map

### App Layer
| File | Purpose |
|------|---------|
| `src/app/layout.tsx` | Root RSC layout, wraps children with `<Providers>` |
| `src/app/page.tsx` | Renders `<Configurator />` client component |
| `src/app/providers.tsx` | Client wrapper: NuqsAdapter → FeedbackProvider → UI containers |
| `src/app/configurator.tsx` | Main integration: wires AI bridge, config sync, history sync, canvas, panels |

### State Layer
| File | Purpose |
|------|---------|
| `src/types/config.ts` | All types: ProductConfig, UIState, HistoryState, ConfigStore, DEFAULT_CONFIG, MATERIAL_TYPES |
| `src/lib/store/config-store.ts` | Zustand store: config + ui + history state, 20 actions, devtools + subscribeWithSelector middleware |
| `src/lib/store/selectors.ts` | Primitive + computed + composite selectors, custom hooks with useShallow |

### AI Layer
| File | Purpose |
|------|---------|
| `src/lib/ai/providers.ts` | Google Gemini provider factory, rate limit config, retry config, error classification |
| `src/lib/ai/prompts.ts` | SYSTEM_PROMPT, DEVELOPER_PROMPT, buildPrompts(), token estimation |
| `src/lib/ai/streaming.ts` | StreamManager, IncrementalParser, DebouncedEmitter, StreamStateMachine |
| `src/lib/actions/ai.ts` | Server actions: generateConfiguration, generateConfigurationStream, GeminiPartialConfigSchema |

### Schema Layer
| File | Purpose |
|------|---------|
| `src/lib/schemas/config.ts` | ConfigSchema, PartialConfigSchema, OptionsSchema (z.record), validation helpers |
| `src/lib/schemas/ai-response.ts` | AIResponseSchema (success/error union), createErrorResponse, createSuccessResponse |
| `src/lib/schemas/common.ts` | HexColorSchema, UnitIntervalSchema, SafeIdentifierSchema, ChatMessageSchema |
| `src/lib/schemas/index.ts` | Centralized re-exports of all schemas and helpers |

### Integration Layer
| File | Purpose |
|------|---------|
| `src/lib/integration/use-ai-bridge.ts` | Central AI bridge: concurrency lock, context tracking, error routing, manual edit cancellation |
| `src/lib/integration/use-config-sync.ts` | Config sync: URL ↔ Store, change source detection (manual/ai/url/undo/redo/reset/import) |
| `src/lib/integration/use-history-sync.ts` | History sync: undo/redo detection, cross-system notification |

### Hooks Layer
| File | Purpose |
|------|---------|
| `src/lib/hooks/use-ai-stream.ts` | useAIStream (streaming), useAIGenerate (one-off), AbortController, StreamManager lifecycle |
| `src/lib/hooks/use-url-state.ts` | useUrlStateSync (bidirectional, debounced 300ms), useShareableUrl, useClearUrlParams |

### Component Layer (44 files)
| Directory | Contents |
|-----------|----------|
| `src/components/canvas/` | 15 files: CanvasContainer, ConfiguratorCanvas, Scene, Lighting, Environment, Camera, Materials, Product, ProductViewer, LOD, PerformanceMonitor, Debug |
| `src/components/features/ai-chat/` | 5 files: ChatPanel, MessageList, MessageItem, ChatInput, hooks.ts |
| `src/components/features/configurator/` | 5 files: ConfigPanel, Slider, Select, Toggle, ColorPicker, hooks.ts |
| `src/components/features/sharing/` | 4 files: ExportButton, ScreenshotButton, ImportDialog, SharePanel |
| `src/components/ui/` | 6 files: Toast, Banner, Modal, Overlay, Loader, hooks.tsx (FeedbackProvider) |

## 11. Runtime Configuration

### Dependencies (key versions)
- next: 16.1.6 | react: 19.2.3 | three: 0.182.0
- @react-three/fiber: 9.5.0 | @react-three/drei: 10.7.7
- zustand: 5.0.11 | zod: 4.3.6 | ai: 6.0.69
- @ai-sdk/google: 3.0.21 | nuqs: 2.8.7
- tailwindcss: 4.1.18

### Scripts
- `pnpm dev` / `pnpm build` / `pnpm start`
- `pnpm lint` / `pnpm lint:fix` / `pnpm typecheck`
- `pnpm check` (lint + typecheck combined)

### TypeScript Strictness
- `strict: true`, `exactOptionalPropertyTypes: true`
- `noImplicitReturns`, `noUnusedLocals`, `noUnusedParameters`
- `noUncheckedIndexedAccess`, `noFallthroughCasesInSwitch`
- Path aliases: `@/*` → `src/*`

### ESLint Rules (notable)
- `react-hooks/exhaustive-deps: error`
- `@typescript-eslint/no-explicit-any: error`
- `@typescript-eslint/consistent-type-imports: error`
- `no-console: warn` (warn/error allowed)
- `react/no-unknown-property: error` with 100+ R3F property exceptions

## 12. Store Internals (Quick Reference)

### DEFAULT_CONFIG
```
color: '#3B82F6', material: 'plastic', roughness: 0.5, metalness: 0, variant: 'default', options: {}
```

### Material Presets (auto-applied by setMaterial)
```
metal: metalness=1, roughness=0.2 | glass: metalness=0, roughness=0.05
fabric: metalness=0, roughness=0.9 | wood: metalness=0, roughness=0.8
ceramic: metalness=0, roughness=0.3 | plastic: metalness=0, roughness=0.4
```

### History
- MAX_HISTORY_LENGTH: 50
- Undo/redo with past/present/future arrays
- `recoverHistory()` fallback if invalid state detected

### URL Parameters
- `color` (hex without #), `material`, `roughness`, `metalness`, `variant`
- `options` encoded as `key:on,key:off`
- Only non-default values stored. Debounced 300ms. replaceState mode.

## 13. AI Pipeline (Quick Reference)

### Gemini Schema Flow
1. `GeminiPartialConfigSchema` sent to `generateObject`/`streamObject`
2. Options field: `z.array(z.object({ key: string, enabled: boolean }))` (not `z.record()`)
3. `convertGeminiOutput()` converts array `[{key, enabled}]` → record `{key: enabled}`
4. Result validated against canonical `PartialConfigSchema`

### Server Actions (src/lib/actions/ai.ts)
- `generateConfiguration(input)` — full generation with retry (max 2 retries, exponential backoff)
- `generateConfigurationStream(input)` — streaming via `streamObject`
- `generateFromMessage(message)` — convenience wrapper with DEFAULT_CONFIG
- Input sanitized: removes markdown, system prompts, XML tags, truncates to 1000 chars
- 30s timeout via AbortController

### Provider Config
- Model: `gemini-2.0-flash` (free tier)
- Temperature: 0.3 (deterministic)
- Max tokens: 1024
- Rate limits: 10/min, 100/hour (not enforced yet)
