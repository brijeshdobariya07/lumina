# AGENTS.md — Lumina.ai

## Project Overview

Lumina.ai is a 3D product configurator built with Next.js 16, React 19, Three.js, Zustand, and the Vercel AI SDK (Groq provider). Users configure products via a config panel or natural-language AI chat; changes propagate through a Zustand store to a real-time 3D canvas.

## Build / Lint / Test Commands

Package manager: **pnpm**

```bash
pnpm dev          # Start Next.js dev server
pnpm build        # Production build (next build)
pnpm start        # Serve production build
pnpm lint         # ESLint across src/
pnpm lint:fix     # ESLint with autofix
pnpm format       # Prettier write all
pnpm typecheck    # tsc --noEmit
pnpm check        # lint + typecheck combined
```

**Testing:** No test runner is configured yet (Phase 6). The `tests/` directory exists with `components/`, `e2e/`, and `visual/` subdirectories but no tests. When tests are added, the plan is Vitest. Until then, verify changes with `pnpm check`.

## Code Style

### Formatting (Prettier enforced)

- 2 spaces, no tabs. No semicolons. Single quotes. Trailing commas (es5).
- Max line width: 100. LF line endings. Final newline required.

### Imports

- **Type-only imports required:** `import type { Foo } from '...'` (ESLint `consistent-type-imports: error`).
- **Path aliases always:** `@/lib/...`, `@/components/...`, `@/types/...` — never `../../../`.
- **Order:** external packages → `@/` aliases → relative imports (one blank line between groups).
- **Named exports preferred.** Every directory has an `index.ts` barrel file.

### Naming Conventions

| Kind | Convention | Example |
|---|---|---|
| Component files | PascalCase `.tsx` | `ConfigPanel.tsx` |
| Hook files | kebab-case `use-*.ts(x)` | `use-ai-stream.ts` |
| Lib/util files | kebab-case `.ts` | `config-store.ts` |
| Components | PascalCase | `ConfigPanel` |
| Functions/vars | camelCase | `validateConfig` |
| Types/interfaces | PascalCase | `ProductConfig` |
| Constants | UPPER_SNAKE_CASE | `DEFAULT_CONFIG` |
| Selectors | `select` prefix | `selectColor` |
| Custom hooks | `use` prefix | `useConfigColor` |

### Component Pattern (mandatory for all client components)

```tsx
'use client'

import { memo } from 'react'
import type React from 'react'

interface Props { /* ... */ }

function FooComponent(props: Props): React.JSX.Element {
  // ...
}

export const Foo = memo(FooComponent)
Foo.displayName = 'Foo'
```

- Every client component needs `'use client'`, `memo()`, and `.displayName`.
- Return type is `React.JSX.Element`.
- Hooks that return JSX must use `.tsx` extension.
- Server components (layout.tsx, page.tsx) do NOT have `'use client'`.

### TypeScript Strictness

- `strict: true` with `exactOptionalPropertyTypes: true` — write `prop: Type | undefined`, never `prop?: Type`.
- `noUncheckedIndexedAccess: true` — array/object index access returns `T | undefined`.
- `noImplicitReturns: true` — every `useEffect` callback must `return undefined` in all branches.
- `noUnusedLocals` / `noUnusedParameters` — prefix intentionally unused vars with `_`.
- `@typescript-eslint/no-explicit-any: error` — no `any` anywhere.

### Error Handling

- Custom error hierarchy: `BaseError` → `NetworkError`, `ProviderError`, `ValidationError`, `StateCorruptionError`, `TimeoutError`, `RateLimitError`, `SecurityError`, `UnknownError`.
- Errors carry severity (`critical | high | medium | low`) and recovery strategy (`retry | fallback | rollback | degrade | stop`).
- Use type guards (`isBaseError()`, `isRetryable()`) for classification.
- **Never** use `console.log` — only `console.warn` / `console.error` (ESLint `no-console: warn`).
- Guard debug logging with `process.env.NODE_ENV === 'development'`.

### Zustand Patterns

- Use `useShallow` from `zustand/react/shallow` for object selectors (prevents re-renders).
- Selectors are pure functions in `selectors.ts`, wrapped in custom hooks (`useConfigColor()`).
- Store uses `subscribeWithSelector` + `devtools` middleware.

### Zod Patterns (v4)

- Use `.safeParse()` — access errors via `result.error.issues` (not `.errors`).
- `.strict()` on object schemas to reject unknown keys.
- `.describe()` on all fields (provides AI context).
- `z.enum()` needs a tuple: `z.enum(['a', 'b'] as [string, ...string[]])`.
- **`z.record()` is incompatible with Gemini/Groq structured output** — use array-of-objects workaround.

### File Documentation

- Every file starts with a JSDoc block (`@module`, `@remarks`, `@example`).
- Logical sections separated by `// ===...=== // Section Title // ===...===` banners.

### Ref Cleanup in useEffect

```ts
// Always copy refs to local vars before cleanup
const el = ref.current
return () => { /* use el, not ref.current */ }
```

## Architecture Constraints

- **Provider wrapper:** `src/app/providers.tsx` is the single client boundary. Do not add providers elsewhere.
- **Integration hooks** (`src/lib/integration/`) are stable — do not recreate or restructure.
- **AI schema workaround** in `src/lib/actions/ai.ts` — do not revert to `z.record()`.
- **AI provider is Groq** — env var: `GROQ_API_KEY`. Do not switch providers without discussion.
- **No real GLTF model** loaded yet — 3D canvas uses placeholder geometry.

## Key File Map

| Path | Purpose |
|---|---|
| `src/app/layout.tsx` | Root RSC layout, wraps with `<Providers>` |
| `src/app/configurator.tsx` | Main client component wiring all subsystems |
| `src/app/providers.tsx` | NuqsAdapter + FeedbackProvider wrapper |
| `src/types/config.ts` | All core types + `DEFAULT_CONFIG` + `MATERIAL_TYPES` |
| `src/lib/store/config-store.ts` | Zustand store: config + UI + history state |
| `src/lib/store/selectors.ts` | Selectors + custom hooks |
| `src/lib/actions/ai.ts` | Server actions for AI generation (`'use server'`) |
| `src/lib/ai/providers.ts` | Groq provider factory, rate limits, error classification |
| `src/lib/schemas/` | Zod schemas: config, AI response, common validators |
| `src/lib/integration/` | System wiring: AI bridge, config sync, history sync |
| `src/lib/hooks/` | `use-ai-stream.ts`, `use-url-state.ts` |
| `src/components/canvas/` | 3D canvas: scene, camera, lighting, materials, product |
| `src/components/features/` | AI chat panel, config panel, sharing panel |
| `src/components/ui/` | Toast, Banner, Modal, Overlay, Loader |

## Key Dependencies

- next 16.1.6 · react 19.2.3 · three 0.182.0
- @react-three/fiber 9.5.0 · @react-three/drei 10.7.7
- zustand 5.0.11 · zod 4.3.6 · ai 6.0.69 · @ai-sdk/groq 3.0.21
- nuqs 2.8.7 · tailwindcss 4.1.18 (v4 — config via `@theme` in globals.css, no tailwind.config)
