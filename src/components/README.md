# Components

React components organized by rendering context.

## Structure

- `canvas/` — R3F components (Client boundary)
- `dom/` — DOM overlay components (Client boundary)
- `features/` — Feature-specific components

## Rules

- All files in `canvas/` must use `'use client'`
- All interactive DOM components must use `'use client'`
- Import from `@/lib/`, `@/types/` only
