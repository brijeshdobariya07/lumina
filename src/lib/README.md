# Lib

Shared utilities, state management, and server logic.

## Structure

- `actions/` — Server Actions (`'use server'`)
- `schemas/` — Zod validation schemas
- `store/` — Zustand stores
- `hooks/` — Custom React hooks
- `utils/` — Pure utility functions

## Dependency Rules

- `actions/` imports from `schemas/`, `utils/`
- `store/` imports from `types/`, `schemas/`
- `hooks/` imports from `store/`, `utils/`
- `utils/` imports only from `types/`
