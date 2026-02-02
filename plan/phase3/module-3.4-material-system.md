# Phase 3 — Module 3.4

## Material System & PBR Configuration

Status: Complete  
Phase: 3D Rendering Engine  
Module: 3.4  
Priority: Critical

---

## 1. Objective

Implement a flexible, physically-based rendering (PBR) material system that maps configuration state to visual
appearance.

This module enables realistic material rendering and smooth transitions.

No post-processing or animations are allowed in this module.

---

## 2. Scope

This module covers only:

- Material presets
- PBR configuration
- State → material mapping
- Texture handling
- Smooth property transitions
- Environment reflection tuning

Out of scope:

- Model loading
- Lighting setup
- Camera logic
- Animations
- Post-processing
- AI integration

---

## 3. Deliverables

At completion, the project must:

- Render realistic materials
- Support all defined material types
- Transition smoothly between states
- Avoid visual artifacts
- Maintain performance

---

## 4. File Location

All material logic must be implemented in:

src/components/canvas/Materials.tsx

Optional helpers:

src/lib/utils/material.ts

No other locations are allowed.

---

## 5. Supported Material Types

The system must support:

- plastic
- metal
- wood
- fabric
- glass
- ceramic

These must align with Phase 2.1 types.

---

## 6. Material Presets

Each material type must define:

- baseColor
- roughness
- metalness
- envMapIntensity
- optional texture maps

Presets must be centralized and reusable.

---

## 7. PBR Configuration

Materials must use:

THREE.MeshStandardMaterial

Configuration must include:

- color
- roughness
- metalness
- envMapIntensity
- normalMap (optional)
- roughnessMap (optional)

No custom shaders allowed.

---

## 8. State Mapping

The material system must map:

ProductConfig → MaterialProperties

Rules:

- Config values override presets
- Presets provide defaults
- Invalid values fallback safely

Mapping must be pure and deterministic.

---

## 9. Smooth Transitions

Property changes must be animated using:

- lerp
- exponential smoothing
- useFrame updates

Properties to smooth:

- color
- roughness
- metalness
- envMapIntensity

No abrupt jumps allowed.

---

## 10. Texture Management

If textures are used:

- Must be optimized
- Must be cached
- Must be preloaded if heavy
- Must be disposed properly

Formats:

- WebP
- KTX2 (optional future)

---

## 11. Reflection & Environment Tuning

The system must:

- Tune envMapIntensity per material
- Reduce reflections for fabric/wood
- Increase for metal/glass
- Avoid mirror artifacts

---

## 12. Performance Requirements

The material system must:

- Avoid recreating materials
- Use memoization
- Share materials where safe
- Avoid per-frame allocations

Target: No GC spikes.

---

## 13. Error Handling

The material system must:

- Validate config ranges
- Clamp invalid values
- Fallback to default preset
- Log in dev only

No rendering crashes.

---

## 14. Accessibility

Material changes must:

- Not rely solely on color
- Preserve contrast
- Be compatible with color-blind modes (future-ready)

---

## 15. Documentation Standards

All presets and mappings must include:

- Purpose
- Visual intent
- Performance notes

JSDoc required.

---

## 16. Implementation Steps

The engineer must:

1. Define material presets
2. Create mapping function
3. Implement smoothing logic
4. Integrate with Product component
5. Optimize material reuse
6. Test all materials
7. Document behavior

---

## 17. Validation Checklist

All must pass:

- All materials render
- Transitions smooth
- No flickering
- No memory leaks
- No console errors
- Performance stable

---

## 18. Risks

- Material recreation
- Visual artifacts
- Wrong reflections
- Texture bloat
- Performance loss

These must be avoided.

---

## 19. Completion Criteria

Module is complete only when:

- Material system stable
- All presets validated
- Transitions verified
- Documentation updated

---

## 20. Handoff

After completion:

Proceed to:

Phase 3 — Module 3.5 (Camera System & Controls)
