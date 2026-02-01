# Project Lumina Architecture

## 1. Executive Architecture Overview

### System Purpose

Project Lumina is an AI-powered 3D product configurator that enables users to customize and visualize products in real-time through natural language interactions. The system interprets user intent via large language models and translates configurations into interactive 3D visualizations.

### Core Architecture Pattern

**RSC-First with Client Hydration Islands**

The application employs React Server Components (RSC) as the default rendering strategy, with selective client-side hydration for interactive elements. This pattern minimizes JavaScript payload while maintaining rich interactivity where required.

```
┌─────────────────────────────────────────────────────────────┐
│                      Server (RSC)                           │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Static Layout │ Data Fetching │ Initial Config     │   │
│  └─────────────────────────────────────────────────────┘   │
│                           │                                 │
│                           ▼                                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Serialized Props + HTML                 │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Client (Hydration Islands)                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  R3F Canvas  │  │  Chat Input  │  │  Config Controls │  │
│  │  (Island)    │  │  (Island)    │  │  (Island)        │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Technology Rationale

| Technology | Purpose | Rationale |
|------------|---------|-----------|
| Next.js 14+ | Framework | RSC support, App Router, Server Actions, streaming |
| React Three Fiber | 3D Rendering | Declarative Three.js, React integration, ecosystem |
| Zustand | Client State | Minimal boilerplate, selector-based reactivity, DevTools |
| nuqs | URL State | Type-safe query params, shareable configurations |
| Vercel AI SDK | AI Integration | Streaming responses, structured output, provider abstraction |
| Zod | Validation | Runtime type safety, schema-first design, AI output parsing |
| TypeScript | Language | Static typing, enhanced DX, refactoring confidence |
| Tailwind CSS | Styling | Utility-first, RSC compatible, minimal runtime |

### High-Level Data Flow

```
┌──────────┐    ┌──────────────┐    ┌─────────────────┐    ┌──────────────┐
│  User    │───▶│  Chat Input  │───▶│  Server Action  │───▶│  AI Provider │
│  Intent  │    │  (Client)    │    │  (Server)       │    │  (External)  │
└──────────┘    └──────────────┘    └─────────────────┘    └──────────────┘
                                            │                      │
                                            │◀─────────────────────┘
                                            │     Structured Config
                                            ▼
                                    ┌─────────────────┐
                                    │  Zod Validation │
                                    └─────────────────┘
                                            │
                        ┌───────────────────┼───────────────────┐
                        ▼                   ▼                   ▼
                ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
                │  Zustand     │    │  URL State   │    │  RSC Props   │
                │  Store       │    │  (nuqs)      │    │  (Rerender)  │
                └──────────────┘    └──────────────┘    └──────────────┘
                        │                   │
                        └─────────┬─────────┘
                                  ▼
                          ┌──────────────┐
                          │  R3F Canvas  │
                          │  (Render)    │
                          └──────────────┘
```

---

## 2. System Topology

### Three-Tier Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT BROWSER LAYER                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                         R3F Canvas Container                           │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │ │
│  │  │   Scene     │  │   Camera    │  │   Lights    │  │   Controls   │  │ │
│  │  │   Graph     │  │   System    │  │   Setup     │  │   (Orbit)    │  │ │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └──────────────┘  │ │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                    │ │
│  │  │   Product   │  │  Materials  │  │  Animations │                    │ │
│  │  │   Model     │  │   System    │  │   (Lerp)    │                    │ │
│  │  └─────────────┘  └─────────────┘  └─────────────┘                    │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │
│  │   Zustand Store  │  │   UI Components  │  │   Chat Interface         │  │
│  │   - config       │  │   - Controls     │  │   - Input                │  │
│  │   - ui state     │  │   - Panels       │  │   - History              │  │
│  │   - selections   │  │   - Overlays     │  │   - Streaming Response   │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────────────┘  │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ HTTPS / WebSocket
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          EDGE / SERVER LAYER                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌────────────────────────────────────────────────────────────────────────┐ │
│  │                        Next.js App Router                              │ │
│  │                                                                        │ │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐   │ │
│  │  │   RSC Pages     │  │   Layouts       │  │   Loading States    │   │ │
│  │  │   (app/)        │  │   (Streaming)   │  │   (Suspense)        │   │ │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────┘   │ │
│  │                                                                        │ │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────┐   │ │
│  │  │  Server Actions │  │   API Routes    │  │   Middleware        │   │ │
│  │  │  (AI calls)     │  │   (webhooks)    │  │   (auth, rate limit)│   │ │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────┘   │ │
│  │                                                                        │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ HTTPS
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL SERVICES LAYER                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────────────┐  │
│  │   Vercel AI SDK  │  │   Model Provider │  │   Asset Storage          │  │
│  │   - streamObject │  │   - OpenAI       │  │   - GLTF/GLB files       │  │
│  │   - generateText │  │   - Anthropic    │  │   - Textures             │  │
│  │   - Provider API │  │   - Other LLMs   │  │   - Environment maps     │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────────────┘  │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Application Layer Breakdown

### Directory Structure

```
src/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # Root layout (RSC) - providers, fonts
│   ├── page.tsx                 # Home page (RSC) - initial render
│   ├── loading.tsx              # Suspense fallback
│   ├── error.tsx                # Error boundary (Client)
│   ├── global-error.tsx         # Root error boundary
│   └── api/                     # API routes (if needed for webhooks)
│
├── components/
│   ├── canvas/                  # R3F components (Client boundaries)
│   │   ├── Scene.tsx           # Main scene setup
│   │   ├── Product.tsx         # Product model loader
│   │   ├── Materials.tsx       # Material system
│   │   ├── Lighting.tsx        # Light rig
│   │   ├── Camera.tsx          # Camera controls
│   │   └── Environment.tsx     # HDR environment
│   │
│   ├── dom/                     # DOM overlay components
│   │   ├── ChatInterface.tsx   # Chat input/output (Client)
│   │   ├── ConfigPanel.tsx     # Configuration controls (Client)
│   │   ├── LoadingOverlay.tsx  # Loading states
│   │   └── ErrorDisplay.tsx    # Error presentation
│   │
│   └── features/                # Feature-specific components
│       ├── configurator/       # Product configuration UI
│       ├── ai-chat/            # AI interaction components
│       └── sharing/            # Share/export functionality
│
├── lib/
│   ├── actions/                 # Server Actions
│   │   ├── ai.ts               # AI generation action
│   │   └── config.ts           # Configuration persistence
│   │
│   ├── schemas/                 # Zod schemas
│   │   ├── config.ts           # Configuration schema
│   │   └── ai-response.ts      # AI response validation
│   │
│   ├── store/                   # Zustand stores
│   │   ├── config-store.ts     # Product configuration
│   │   ├── ui-store.ts         # UI state
│   │   └── selectors.ts        # Memoized selectors
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── use-config.ts       # Configuration hook
│   │   ├── use-ai-chat.ts      # AI interaction hook
│   │   └── use-url-state.ts    # nuqs integration
│   │
│   └── utils/                   # Utility functions
│       ├── three-helpers.ts    # Three.js utilities
│       ├── color.ts            # Color manipulation
│       └── debounce.ts         # Input debouncing
│
├── types/                       # TypeScript type definitions
│   ├── config.ts               # Configuration types
│   ├── three.ts                # Three.js type extensions
│   └── api.ts                  # API response types
│
└── styles/                      # Global styles
    └── globals.css             # Tailwind imports, CSS variables
```

### Boundary Definitions

```typescript
// Server Component (default) - no directive needed
// app/page.tsx
export default async function HomePage() {
  const initialConfig = await getDefaultConfig();
  return (
    <main>
      <ConfiguratorShell initialConfig={initialConfig} />
    </main>
  );
}

// Client Component - explicit directive required
// components/canvas/Scene.tsx
'use client';

import { Canvas } from '@react-three/fiber';

export function Scene({ config }: SceneProps) {
  // Interactive 3D rendering
}
```

**Client Boundary Rules:**
- `'use client'` directive at the top of file
- All files in `components/canvas/` are client components
- Interactive DOM components (chat, controls) are client components
- Hooks using browser APIs require client boundary

**Server Boundary Rules:**
- No directive = server component (default)
- Data fetching happens in server components
- Server Actions defined with `'use server'`
- Layouts remain server components where possible

### Module Dependency Rules

```
┌─────────────────────────────────────────────────────────────┐
│                    DEPENDENCY DIRECTION                      │
│                    (imports flow downward)                   │
└─────────────────────────────────────────────────────────────┘

    app/
      │
      ├──────────────────────┐
      ▼                      ▼
  components/            lib/actions/
      │                      │
      ├──────────┬───────────┤
      ▼          ▼           ▼
  lib/hooks/  lib/store/  lib/schemas/
      │          │           │
      └──────────┴───────────┘
                 │
                 ▼
            lib/utils/
                 │
                 ▼
             types/
```

**Import Rules:**
1. `app/` imports from `components/`, `lib/`
2. `components/` imports from `lib/`, `types/`
3. `lib/actions/` imports from `lib/schemas/`, `lib/utils/`
4. `lib/store/` imports from `types/`, `lib/schemas/`
5. `lib/utils/` imports only from `types/`
6. **Circular imports are prohibited**

---

## 4. Data & State Architecture

### Three-Tier State Model

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              STATE HIERARCHY                                 │
└─────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│  TIER 1: SERVER STATE                                                        │
│  ─────────────────────                                                       │
│  Source of truth for initial data and mutations                              │
│                                                                              │
│  • RSC Props: Initial configuration passed from server                       │
│  • Server Actions: Mutations that require server validation                  │
│  • Revalidation: Cache invalidation triggers re-render                       │
│                                                                              │
│  Persistence: Database, KV store, or external API                            │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ Props / Action Results
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  TIER 2: CLIENT STATE (Zustand)                                              │
│  ──────────────────────────────                                              │
│  Ephemeral state for UI interactions and optimistic updates                  │
│                                                                              │
│  • Configuration: Current product settings (color, materials, options)       │
│  • UI State: Panel visibility, selection, hover states                       │
│  • Pending State: Optimistic updates awaiting server confirmation            │
│                                                                              │
│  Persistence: Memory only (rehydrated from URL or server)                    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ Selector subscriptions
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  TIER 3: URL STATE (nuqs)                                                    │
│  ────────────────────────                                                    │
│  Shareable, bookmarkable configuration state                                 │
│                                                                              │
│  • Config Params: ?color=red&material=metal&variant=large                    │
│  • View Params: ?view=front&zoom=1.5                                         │
│  • Share Token: ?share=abc123 (for saved configurations)                     │
│                                                                              │
│  Persistence: Browser URL bar, shareable links                               │
└─────────────────────────────────────────────────────────────────────────────┘
```

### State Synchronization Flow

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  User Input  │────▶│  UI Handler  │────▶│  Zustand     │
│              │     │              │     │  setState    │
└──────────────┘     └──────────────┘     └──────────────┘
                                                 │
                     ┌───────────────────────────┤
                     │                           │
                     ▼                           ▼
              ┌──────────────┐           ┌──────────────┐
              │  nuqs sync   │           │  Component   │
              │  (URL update)│           │  Re-render   │
              └──────────────┘           └──────────────┘
                     │
                     ▼
              ┌──────────────┐
              │  Server      │ (if persistence needed)
              │  Action      │
              └──────────────┘
```

### Zustand Store Schema

```typescript
// lib/store/config-store.ts
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

// Configuration types
interface ProductConfig {
  color: string;           // Hex color value
  material: MaterialType;  // 'plastic' | 'metal' | 'wood' | 'fabric'
  roughness: number;       // 0-1 range
  metalness: number;       // 0-1 range
  variant: string;         // Product variant ID
  options: Record<string, boolean>; // Feature toggles
}

interface UIState {
  selectedPart: string | null;
  hoveredPart: string | null;
  panelOpen: 'config' | 'chat' | null;
  isLoading: boolean;
  error: string | null;
}

interface ConfigStore {
  // State
  config: ProductConfig;
  ui: UIState;
  history: ProductConfig[];

  // Actions
  setColor: (color: string) => void;
  setMaterial: (material: MaterialType) => void;
  setRoughness: (roughness: number) => void;
  setMetalness: (metalness: number) => void;
  setVariant: (variant: string) => void;
  toggleOption: (option: string) => void;

  // Batch update (for AI-generated configs)
  applyConfig: (partial: Partial<ProductConfig>) => void;

  // UI actions
  selectPart: (part: string | null) => void;
  hoverPart: (part: string | null) => void;
  togglePanel: (panel: 'config' | 'chat') => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;

  // History
  undo: () => void;
  canUndo: () => boolean;
}

export const useConfigStore = create<ConfigStore>()(
  subscribeWithSelector((set, get) => ({
    config: {
      color: '#3B82F6',
      material: 'plastic',
      roughness: 0.5,
      metalness: 0,
      variant: 'default',
      options: {},
    },

    ui: {
      selectedPart: null,
      hoveredPart: null,
      panelOpen: null,
      isLoading: false,
      error: null,
    },

    history: [],

    setColor: (color) => set((state) => ({
      history: [...state.history, state.config],
      config: { ...state.config, color },
    })),

    setMaterial: (material) => set((state) => ({
      history: [...state.history, state.config],
      config: {
        ...state.config,
        material,
        // Auto-adjust material properties
        metalness: material === 'metal' ? 1 : 0,
        roughness: material === 'metal' ? 0.2 : 0.5,
      },
    })),

    applyConfig: (partial) => set((state) => ({
      history: [...state.history, state.config],
      config: { ...state.config, ...partial },
    })),

    undo: () => {
      const { history } = get();
      if (history.length === 0) return;

      const previous = history[history.length - 1];
      set({
        config: previous,
        history: history.slice(0, -1),
      });
    },

    canUndo: () => get().history.length > 0,

    // ... remaining action implementations
  }))
);

// Memoized selectors
// lib/store/selectors.ts
export const selectColor = (state: ConfigStore) => state.config.color;
export const selectMaterial = (state: ConfigStore) => state.config.material;
export const selectMaterialProps = (state: ConfigStore) => ({
  roughness: state.config.roughness,
  metalness: state.config.metalness,
});
export const selectIsLoading = (state: ConfigStore) => state.ui.isLoading;
```

---

## 5. AI Integration Architecture

### Configuration Schema (Zod)

```typescript
// lib/schemas/config.ts
import { z } from 'zod';

export const MaterialTypeSchema = z.enum([
  'plastic',
  'metal',
  'wood',
  'fabric',
  'glass',
  'ceramic',
]);

export const ConfigSchema = z.object({
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Must be valid hex color')
    .describe('Product color as hex value (e.g., #FF5733)'),

  material: MaterialTypeSchema
    .describe('Surface material type'),

  roughness: z
    .number()
    .min(0)
    .max(1)
    .describe('Surface roughness from 0 (smooth/glossy) to 1 (rough/matte)'),

  metalness: z
    .number()
    .min(0)
    .max(1)
    .describe('Metallic appearance from 0 (non-metallic) to 1 (fully metallic)'),

  variant: z
    .string()
    .optional()
    .describe('Product variant identifier'),

  options: z
    .record(z.boolean())
    .optional()
    .describe('Feature toggles as key-value pairs'),
});

export type ProductConfig = z.infer<typeof ConfigSchema>;

// Partial schema for incremental updates
export const PartialConfigSchema = ConfigSchema.partial();
export type PartialProductConfig = z.infer<typeof PartialConfigSchema>;
```

### Server Action Implementation

```typescript
// lib/actions/ai.ts
'use server';

import { streamObject } from 'ai';
import { openai } from '@ai-sdk/openai';
import { PartialConfigSchema, type PartialProductConfig } from '@/lib/schemas/config';
import { createStreamableValue } from 'ai/rsc';

const SYSTEM_PROMPT = `You are a product configuration assistant for a 3D product customizer.

Your role is to interpret user requests and generate configuration parameters.

Available configuration options:
- color: Hex color value (e.g., #FF5733)
- material: One of "plastic", "metal", "wood", "fabric", "glass", "ceramic"
- roughness: Number 0-1 (0 = glossy, 1 = matte)
- metalness: Number 0-1 (0 = non-metallic, 1 = metallic)
- variant: Product variant ID if user requests size/model change
- options: Feature toggles as boolean key-value pairs

Guidelines:
1. Only include fields the user explicitly or implicitly requested to change
2. For color requests, choose appropriate hex values that match the description
3. When setting material to "metal", suggest metalness close to 1
4. For "shiny" or "glossy" requests, use low roughness values
5. For "matte" or "soft" requests, use high roughness values
6. If the request is ambiguous, make reasonable assumptions based on context

Respond ONLY with the configuration object. Do not include explanations.`;

export async function generateConfiguration(
  userMessage: string,
  currentConfig: PartialProductConfig
) {
  const stream = createStreamableValue<PartialProductConfig>();

  (async () => {
    try {
      const { partialObjectStream } = await streamObject({
        model: openai('gpt-4-turbo'),
        schema: PartialConfigSchema,
        system: SYSTEM_PROMPT,
        prompt: `Current configuration: ${JSON.stringify(currentConfig)}

User request: "${userMessage}"

Generate the updated configuration fields:`,
      });

      for await (const partial of partialObjectStream) {
        stream.update(partial);
      }

      stream.done();
    } catch (error) {
      stream.error(error instanceof Error ? error : new Error('AI generation failed'));
    }
  })();

  return { stream: stream.value };
}
```

### Error Handling Strategy

```typescript
// lib/actions/ai.ts (continued)

export async function generateConfigurationSafe(
  userMessage: string,
  currentConfig: PartialProductConfig
): Promise<{
  success: boolean;
  config?: PartialProductConfig;
  error?: string;
}> {
  // Input validation
  if (!userMessage.trim()) {
    return { success: false, error: 'Message cannot be empty' };
  }

  if (userMessage.length > 1000) {
    return { success: false, error: 'Message too long (max 1000 characters)' };
  }

  try {
    const result = await generateObject({
      model: openai('gpt-4-turbo'),
      schema: PartialConfigSchema,
      system: SYSTEM_PROMPT,
      prompt: `Current: ${JSON.stringify(currentConfig)}\nRequest: "${userMessage}"`,
      maxRetries: 2,
    });

    // Validate the generated config
    const validated = PartialConfigSchema.safeParse(result.object);

    if (!validated.success) {
      console.error('AI generated invalid config:', validated.error);
      return {
        success: false,
        error: 'Generated configuration was invalid'
      };
    }

    return { success: true, config: validated.data };

  } catch (error) {
    console.error('AI generation error:', error);

    // Return user-friendly error messages
    if (error instanceof Error) {
      if (error.message.includes('rate limit')) {
        return { success: false, error: 'Too many requests. Please wait a moment.' };
      }
      if (error.message.includes('timeout')) {
        return { success: false, error: 'Request timed out. Please try again.' };
      }
    }

    return { success: false, error: 'Failed to process your request' };
  }
}
```

---

## 6. Rendering & 3D Pipeline

### R3F Component Hierarchy

```
<Canvas>
  └── <Suspense fallback={<Loader />}>
        └── <Scene>
              ├── <Environment />          # HDR lighting
              ├── <Lighting />             # Key, fill, rim lights
              ├── <CameraRig />            # Animated camera
              │     └── <OrbitControls />  # User interaction
              ├── <Product />              # Main model
              │     ├── <Model />          # GLTF geometry
              │     └── <Materials />      # PBR materials
              └── <Effects />              # Post-processing
                    ├── <SSAO />
                    └── <ToneMapping />
```

### Scene Graph Structure

```typescript
// components/canvas/Scene.tsx
'use client';

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { Environment, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { Product } from './Product';
import { Lighting } from './Lighting';
import { Loader } from './Loader';

interface SceneProps {
  config: ProductConfig;
  onPartClick?: (partName: string) => void;
  onPartHover?: (partName: string | null) => void;
}

export function Scene({ config, onPartClick, onPartHover }: SceneProps) {
  return (
    <Canvas
      gl={{ antialias: true, alpha: false }}
      dpr={[1, 2]} // Responsive pixel ratio
      camera={{ position: [0, 0, 5], fov: 45 }}
    >
      <color attach="background" args={['#f5f5f5']} />

      <Suspense fallback={<Loader />}>
        <Environment preset="studio" />

        <Lighting />

        <Product
          config={config}
          onPartClick={onPartClick}
          onPartHover={onPartHover}
        />

        <OrbitControls
          enablePan={false}
          minDistance={3}
          maxDistance={10}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 1.5}
        />
      </Suspense>
    </Canvas>
  );
}
```

### GLTF Loading Strategy

```typescript
// components/canvas/Product.tsx
'use client';

import { useGLTF } from '@react-three/drei';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { lerp } from 'three/src/math/MathUtils';

// Preload models for faster initial render
useGLTF.preload('/models/product.glb');

interface ProductProps {
  config: ProductConfig;
  onPartClick?: (partName: string) => void;
  onPartHover?: (partName: string | null) => void;
}

export function Product({ config, onPartClick, onPartHover }: ProductProps) {
  const { nodes, materials } = useGLTF('/models/product.glb');
  const meshRef = useRef<THREE.Mesh>(null);

  // Memoize color to prevent unnecessary re-renders
  const targetColor = useMemo(
    () => new THREE.Color(config.color),
    [config.color]
  );

  // Current color for lerp animation
  const currentColor = useRef(new THREE.Color(config.color));

  // Smooth color transition
  useFrame((_, delta) => {
    if (meshRef.current) {
      const material = meshRef.current.material as THREE.MeshStandardMaterial;

      currentColor.current.lerp(targetColor, 1 - Math.exp(-5 * delta));
      material.color.copy(currentColor.current);

      // Smooth material property transitions
      material.roughness = lerp(
        material.roughness,
        config.roughness,
        1 - Math.exp(-5 * delta)
      );
      material.metalness = lerp(
        material.metalness,
        config.metalness,
        1 - Math.exp(-5 * delta)
      );
    }
  });

  return (
    <mesh
      ref={meshRef}
      geometry={(nodes.ProductMesh as THREE.Mesh).geometry}
      onClick={(e) => {
        e.stopPropagation();
        onPartClick?.(e.object.name);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onPartHover?.(e.object.name);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onPartHover?.(null);
        document.body.style.cursor = 'auto';
      }}
    >
      <meshStandardMaterial
        color={config.color}
        roughness={config.roughness}
        metalness={config.metalness}
        envMapIntensity={1}
      />
    </mesh>
  );
}
```

### Material System

```typescript
// components/canvas/Materials.tsx
'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';

interface MaterialProps {
  type: MaterialType;
  color: string;
  roughness: number;
  metalness: number;
}

const MATERIAL_PRESETS: Record<MaterialType, Partial<MaterialProps>> = {
  plastic: { roughness: 0.4, metalness: 0 },
  metal: { roughness: 0.2, metalness: 1 },
  wood: { roughness: 0.8, metalness: 0 },
  fabric: { roughness: 0.9, metalness: 0 },
  glass: { roughness: 0.05, metalness: 0 },
  ceramic: { roughness: 0.3, metalness: 0 },
};

export function useMaterialConfig(props: MaterialProps) {
  const preset = MATERIAL_PRESETS[props.type];

  return useMemo(() => ({
    color: new THREE.Color(props.color),
    roughness: props.roughness ?? preset.roughness,
    metalness: props.metalness ?? preset.metalness,
    envMapIntensity: props.type === 'metal' ? 1.5 : 1,
  }), [props.color, props.roughness, props.metalness, props.type]);
}
```

### Performance Considerations

```typescript
// Instance batching for repeated elements
import { Instances, Instance } from '@react-three/drei';

function InstancedButtons({ positions }: { positions: Vector3[] }) {
  return (
    <Instances limit={100}>
      <sphereGeometry args={[0.1, 16, 16]} />
      <meshStandardMaterial color="#333" />
      {positions.map((pos, i) => (
        <Instance key={i} position={pos} />
      ))}
    </Instances>
  );
}

// LOD for complex models
import { LOD } from 'three';
import { useFrame } from '@react-three/fiber';

function ProductWithLOD({ config }: ProductProps) {
  const lodRef = useRef<LOD>(null);

  const highDetail = useGLTF('/models/product-high.glb');
  const lowDetail = useGLTF('/models/product-low.glb');

  useFrame(({ camera }) => {
    lodRef.current?.update(camera);
  });

  return (
    <lOD ref={lodRef}>
      <mesh geometry={highDetail.nodes.Mesh.geometry} />  {/* Distance 0-5 */}
      <mesh geometry={lowDetail.nodes.Mesh.geometry} />   {/* Distance 5+ */}
    </lOD>
  );
}
```

---

## 7. Security & Reliability

### Input Validation

All external inputs are validated at system boundaries using Zod schemas:

```typescript
// Middleware validation
// middleware.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const RequestSchema = z.object({
  message: z.string().min(1).max(1000),
});

export function middleware(request: NextRequest) {
  // Rate limiting check
  const ip = request.ip ?? 'anonymous';
  const rateLimitResult = checkRateLimit(ip);

  if (!rateLimitResult.allowed) {
    return NextResponse.json(
      { error: 'Rate limit exceeded' },
      { status: 429, headers: { 'Retry-After': String(rateLimitResult.retryAfter) } }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: '/api/:path*',
};
```

### Rate Limiting

```typescript
// lib/utils/rate-limit.ts
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '60 s'), // 10 requests per minute
  analytics: true,
});

export async function checkRateLimit(identifier: string) {
  const { success, limit, remaining, reset } = await ratelimit.limit(identifier);

  return {
    allowed: success,
    limit,
    remaining,
    retryAfter: Math.ceil((reset - Date.now()) / 1000),
  };
}
```

### Error Boundaries

```typescript
// app/error.tsx
'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to error reporting service
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h2 className="text-xl font-semibold mb-4">Something went wrong</h2>
      <button
        onClick={reset}
        className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
      >
        Try again
      </button>
    </div>
  );
}

// 3D-specific error boundary
// components/canvas/CanvasErrorBoundary.tsx
'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback: ReactNode;
}

interface State {
  hasError: boolean;
}

export class CanvasErrorBoundary extends Component<Props, State> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('3D rendering error:', error);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
```

### Content Security Policy

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval'", // Required for Three.js
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self' https://api.openai.com",
      "frame-ancestors 'none'",
    ].join('; '),
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
];

module.exports = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};
```

### Environment Variables

```typescript
// env.ts - Runtime environment validation
import { z } from 'zod';

const envSchema = z.object({
  // Required
  OPENAI_API_KEY: z.string().min(1),

  // Optional with defaults
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  RATE_LIMIT_REQUESTS: z.coerce.number().default(10),
  RATE_LIMIT_WINDOW: z.coerce.number().default(60),
});

export const env = envSchema.parse(process.env);

// Type-safe environment access
declare global {
  namespace NodeJS {
    interface ProcessEnv extends z.infer<typeof envSchema> {}
  }
}
```

---

## 8. Performance Strategy

### RSC Streaming Benefits

```
Traditional SSR:
  Server ──────────────────────────────────────▶ Client
         [Render all] ─────────────────────────▶ [Hydrate all]
                       ~3s to interactive

RSC Streaming:
  Server ────────┬───────┬───────┬─────────────▶ Client
         [Shell]─┘[Data]─┘[More]─┘
         ~200ms    ~500ms  ~1s
                   Progressive interactivity
```

```typescript
// app/page.tsx - Streaming with Suspense
import { Suspense } from 'react';

export default function Page() {
  return (
    <main>
      {/* Immediate render */}
      <Header />

      {/* Stream when ready */}
      <Suspense fallback={<ConfigSkeleton />}>
        <ConfigPanel />
      </Suspense>

      {/* Stream independently */}
      <Suspense fallback={<CanvasSkeleton />}>
        <Canvas3D />
      </Suspense>
    </main>
  );
}
```

### Bundle Splitting

```typescript
// next.config.js
module.exports = {
  experimental: {
    optimizePackageImports: ['three', '@react-three/fiber', '@react-three/drei'],
  },
};

// Dynamic imports for heavy components
// components/dom/ChatInterface.tsx
import dynamic from 'next/dynamic';

const EmojiPicker = dynamic(() => import('./EmojiPicker'), {
  loading: () => <div className="w-8 h-8 bg-gray-200 animate-pulse rounded" />,
  ssr: false,
});
```

### 3D Asset Optimization

```bash
# GLTF optimization pipeline
# 1. Export from 3D software as GLB
# 2. Optimize with gltf-transform

npx @gltf-transform/cli optimize input.glb output.glb \
  --compress draco \
  --texture-compress webp \
  --simplify-ratio 0.75

# Target file sizes:
# - Main product model: < 500KB
# - Environment map: < 200KB (use low-res HDR)
# - Textures: WebP format, max 1024x1024
```

### Memoization Patterns

```typescript
// Heavy computation memoization
function ProductViewer({ config }: ProductProps) {
  // Memoize geometry transformations
  const processedGeometry = useMemo(() => {
    return computeNormals(geometry);
  }, [geometry]);

  // Memoize material creation
  const material = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: config.color,
      roughness: config.roughness,
      metalness: config.metalness,
    });
  }, [config.color, config.roughness, config.metalness]);

  // Memoize callbacks
  const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
    onPartClick?.(e.object.name);
  }, [onPartClick]);

  return <mesh geometry={processedGeometry} material={material} onClick={handleClick} />;
}
```

### Debounced Input Handling

```typescript
// lib/hooks/use-debounced-config.ts
import { useCallback, useRef } from 'react';
import { useConfigStore } from '@/lib/store/config-store';

export function useDebouncedColor(delay = 150) {
  const setColor = useConfigStore((state) => state.setColor);
  const timeoutRef = useRef<NodeJS.Timeout>();

  return useCallback((color: string) => {
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setColor(color);
    }, delay);
  }, [setColor, delay]);
}

// Usage in color picker
function ColorPicker() {
  const debouncedSetColor = useDebouncedColor();

  return (
    <input
      type="color"
      onChange={(e) => debouncedSetColor(e.target.value)}
    />
  );
}
```

---

## 9. Testing Architecture

### Playwright E2E Structure

```
tests/
├── e2e/
│   ├── configurator.spec.ts    # Main configuration flows
│   ├── ai-chat.spec.ts         # AI interaction tests
│   ├── sharing.spec.ts         # URL sharing tests
│   └── fixtures/
│       ├── test-configs.json   # Test configuration data
│       └── mock-responses.json # Mock AI responses
│
├── components/
│   ├── ConfigPanel.spec.tsx    # Component tests
│   └── ChatInput.spec.tsx
│
└── visual/
    ├── snapshots/              # Visual regression baselines
    └── canvas.visual.spec.ts   # 3D visual tests
```

### E2E Test Example

```typescript
// tests/e2e/configurator.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Product Configurator', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="canvas-ready"]');
  });

  test('changes product color via color picker', async ({ page }) => {
    const colorPicker = page.getByTestId('color-picker');
    await colorPicker.fill('#FF0000');

    // Verify URL state updated
    await expect(page).toHaveURL(/color=FF0000/);

    // Verify visual change (canvas screenshot)
    await expect(page.getByTestId('canvas')).toHaveScreenshot('red-product.png');
  });

  test('applies AI-generated configuration', async ({ page }) => {
    await page.getByTestId('chat-input').fill('Make it blue and metallic');
    await page.getByTestId('chat-submit').click();

    // Wait for AI response
    await page.waitForSelector('[data-testid="ai-response"]');

    // Verify configuration applied
    const config = await page.evaluate(() => {
      return JSON.parse(localStorage.getItem('config') || '{}');
    });

    expect(config.material).toBe('metal');
    expect(config.color).toMatch(/blue/i);
  });
});
```

### Component Testing Strategy

```typescript
// tests/components/ConfigPanel.spec.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { ConfigPanel } from '@/components/dom/ConfigPanel';
import { useConfigStore } from '@/lib/store/config-store';

// Mock the store
jest.mock('@/lib/store/config-store');

describe('ConfigPanel', () => {
  beforeEach(() => {
    (useConfigStore as jest.Mock).mockImplementation((selector) =>
      selector({
        config: { color: '#3B82F6', material: 'plastic', roughness: 0.5, metalness: 0 },
        setColor: jest.fn(),
        setMaterial: jest.fn(),
      })
    );
  });

  it('displays current configuration', () => {
    render(<ConfigPanel />);

    expect(screen.getByDisplayValue('#3B82F6')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toHaveValue('plastic');
  });

  it('calls setMaterial when material changes', () => {
    const setMaterial = jest.fn();
    (useConfigStore as jest.Mock).mockReturnValue({ setMaterial });

    render(<ConfigPanel />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'metal' } });

    expect(setMaterial).toHaveBeenCalledWith('metal');
  });
});
```

### Visual Regression for 3D

```typescript
// tests/visual/canvas.visual.spec.ts
import { test, expect } from '@playwright/test';

test.describe('3D Visual Regression', () => {
  test('renders default product correctly', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="canvas-ready"]');

    // Wait for 3D scene to stabilize
    await page.waitForTimeout(1000);

    await expect(page.getByTestId('canvas')).toHaveScreenshot('default-product.png', {
      maxDiffPixels: 100, // Allow minor anti-aliasing differences
    });
  });

  test('renders metal material correctly', async ({ page }) => {
    await page.goto('/?material=metal&metalness=1');
    await page.waitForSelector('[data-testid="canvas-ready"]');
    await page.waitForTimeout(1000);

    await expect(page.getByTestId('canvas')).toHaveScreenshot('metal-product.png', {
      maxDiffPixels: 100,
    });
  });
});
```

### AI Response Mocking

```typescript
// tests/fixtures/mock-ai.ts
import { http, HttpResponse } from 'msw';

export const aiHandlers = [
  http.post('https://api.openai.com/v1/chat/completions', () => {
    return HttpResponse.json({
      choices: [{
        message: {
          content: JSON.stringify({
            color: '#0066FF',
            material: 'metal',
            metalness: 1,
            roughness: 0.2,
          }),
        },
      }],
    });
  }),
];

// tests/setup.ts
import { setupServer } from 'msw/node';
import { aiHandlers } from './fixtures/mock-ai';

export const server = setupServer(...aiHandlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

---

## 10. Deployment & Environment

### Vercel Configuration

```json
// vercel.json
{
  "framework": "nextjs",
  "regions": ["iad1", "sfo1"],
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  },
  "headers": [
    {
      "source": "/models/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key for AI generation |
| `UPSTASH_REDIS_REST_URL` | Production | Rate limiting Redis URL |
| `UPSTASH_REDIS_REST_TOKEN` | Production | Rate limiting Redis token |
| `NEXT_PUBLIC_APP_URL` | No | Public URL for sharing features |

```bash
# .env.local (development)
OPENAI_API_KEY=sk-...
NEXT_PUBLIC_APP_URL=http://localhost:3000

# .env.production (via Vercel dashboard)
OPENAI_API_KEY=sk-...
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
NEXT_PUBLIC_APP_URL=https://lumina.vercel.app
```

### Build Pipeline

```yaml
# GitHub Actions workflow
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - run: pnpm install
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test

      - name: Install Playwright
        run: pnpm exec playwright install --with-deps

      - name: Run E2E tests
        run: pnpm test:e2e

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

### Production Checklist

- [ ] Environment variables configured in Vercel dashboard
- [ ] Rate limiting Redis provisioned and connected
- [ ] 3D assets optimized and uploaded to `/public/models/`
- [ ] Error tracking service configured (Sentry recommended)
- [ ] Analytics integration verified
- [ ] CSP headers validated
- [ ] Lighthouse performance audit passed (target: 90+)
- [ ] E2E tests passing on preview deployment
- [ ] Visual regression baselines updated

---

## 11. Coding Conventions

### TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true
  }
}
```

### Component Naming

| Type | Convention | Example |
|------|------------|---------|
| React Component | PascalCase | `ConfigPanel.tsx` |
| Hook | camelCase with `use` prefix | `useConfigStore.ts` |
| Utility | camelCase | `formatColor.ts` |
| Type/Interface | PascalCase | `ProductConfig` |
| Constant | SCREAMING_SNAKE_CASE | `MAX_FILE_SIZE` |
| Zod Schema | PascalCase with `Schema` suffix | `ConfigSchema` |

### File Organization

```typescript
// Component file structure
// components/dom/ConfigPanel.tsx

// 1. Imports (external, then internal, then types)
import { useState, useCallback } from 'react';
import { useConfigStore } from '@/lib/store/config-store';
import type { ProductConfig } from '@/types/config';

// 2. Types (if component-specific)
interface ConfigPanelProps {
  initialConfig?: Partial<ProductConfig>;
  onConfigChange?: (config: ProductConfig) => void;
}

// 3. Constants
const MATERIAL_OPTIONS = ['plastic', 'metal', 'wood', 'fabric'] as const;

// 4. Component
export function ConfigPanel({ initialConfig, onConfigChange }: ConfigPanelProps) {
  // Hooks first
  const config = useConfigStore((state) => state.config);
  const setColor = useConfigStore((state) => state.setColor);

  // Local state
  const [isExpanded, setIsExpanded] = useState(false);

  // Callbacks
  const handleColorChange = useCallback((color: string) => {
    setColor(color);
    onConfigChange?.({ ...config, color });
  }, [config, setColor, onConfigChange]);

  // Render
  return (
    <div className="config-panel">
      {/* JSX */}
    </div>
  );
}
```

### Prohibited Patterns

```typescript
// NO: useEffect chains for derived state
useEffect(() => {
  setDerivedValue(computeFromProps(props));
}, [props]);

// YES: Compute during render or useMemo
const derivedValue = useMemo(() => computeFromProps(props), [props]);

// NO: any type
function processData(data: any) { }

// YES: Explicit types or generics
function processData<T extends BaseData>(data: T) { }

// NO: Inline object/array in dependencies
useEffect(() => {}, [{ key: value }]);

// YES: Stable references
const config = useMemo(() => ({ key: value }), [value]);
useEffect(() => {}, [config]);

// NO: Direct DOM manipulation
document.getElementById('app').style.color = 'red';

// YES: React state/refs
const [color, setColor] = useState('red');

// NO: Barrel exports in performance-critical paths
export * from './components';

// YES: Direct imports
export { ConfigPanel } from './ConfigPanel';
```

### Import Ordering

```typescript
// 1. React
import { useState, useEffect, useCallback } from 'react';

// 2. External libraries (alphabetical)
import { Canvas } from '@react-three/fiber';
import { z } from 'zod';
import { create } from 'zustand';

// 3. Internal absolute imports
import { useConfigStore } from '@/lib/store/config-store';
import { ConfigSchema } from '@/lib/schemas/config';

// 4. Relative imports
import { ProductModel } from './ProductModel';
import { Lighting } from './Lighting';

// 5. Types (if using import type)
import type { ProductConfig } from '@/types/config';

// 6. Styles (if any)
import styles from './Scene.module.css';
```

---

## 12. Future Scalability

### Multi-Model Support Path

```typescript
// Future: Provider abstraction
// lib/ai/providers.ts
interface AIProvider {
  generateConfig(prompt: string, current: ProductConfig): Promise<Partial<ProductConfig>>;
  streamConfig(prompt: string, current: ProductConfig): AsyncIterable<Partial<ProductConfig>>;
}

class OpenAIProvider implements AIProvider {
  async generateConfig(prompt: string, current: ProductConfig) {
    // OpenAI implementation
  }
}

class AnthropicProvider implements AIProvider {
  async generateConfig(prompt: string, current: ProductConfig) {
    // Anthropic implementation
  }
}

// Factory pattern for provider selection
export function createProvider(type: 'openai' | 'anthropic'): AIProvider {
  switch (type) {
    case 'openai': return new OpenAIProvider();
    case 'anthropic': return new AnthropicProvider();
  }
}
```

### Real-Time Collaboration Considerations

```
Future Architecture:
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Client A   │────▶│   Y.js CRDT  │◀────│   Client B   │
└──────────────┘     │   Document   │     └──────────────┘
                     └──────────────┘
                            │
                            ▼
                     ┌──────────────┐
                     │   WebSocket  │
                     │   Provider   │
                     └──────────────┘

State sync via CRDT:
- Product configuration synced in real-time
- Cursor positions for collaborative selection
- Undo/redo history preserved per-user
```

### Asset CDN Integration

```typescript
// Future: Dynamic asset loading from CDN
// lib/assets/loader.ts
const CDN_BASE = process.env.NEXT_PUBLIC_CDN_URL;

export function getAssetUrl(path: string, options?: AssetOptions): string {
  const params = new URLSearchParams();

  if (options?.quality) params.set('q', String(options.quality));
  if (options?.format) params.set('f', options.format);

  return `${CDN_BASE}/${path}?${params}`;
}

// Usage
const modelUrl = getAssetUrl('models/product-v2.glb', { quality: 'high' });
```

### Analytics Integration Points

```typescript
// lib/analytics/events.ts
export const AnalyticsEvents = {
  // Configuration events
  CONFIG_CHANGED: 'config_changed',
  AI_PROMPT_SUBMITTED: 'ai_prompt_submitted',
  AI_CONFIG_APPLIED: 'ai_config_applied',

  // Interaction events
  MODEL_ROTATED: 'model_rotated',
  PART_SELECTED: 'part_selected',

  // Conversion events
  CONFIG_SHARED: 'config_shared',
  CONFIG_EXPORTED: 'config_exported',
} as const;

// Integration hook
export function useAnalytics() {
  const track = useCallback((event: keyof typeof AnalyticsEvents, data?: Record<string, unknown>) => {
    // Future: Send to analytics provider
    // posthog.capture(AnalyticsEvents[event], data);
    // mixpanel.track(AnalyticsEvents[event], data);

    if (process.env.NODE_ENV === 'development') {
      console.log('[Analytics]', AnalyticsEvents[event], data);
    }
  }, []);

  return { track };
}
```

---

## Document Changelog

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0.0 | 2026-01-22 | System | Initial architecture document |
