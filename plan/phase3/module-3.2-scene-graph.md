# Phase 3 — Module 3.2

## Scene Graph & Base Environment Setup

Status: Complete  
Phase: 3D Rendering Engine  
Module: 3.2  
Priority: Critical

---

## 1. Objective

Design and implement the core 3D scene graph and base environment for Project Lumina.

This module establishes lighting context, world structure, and rendering hierarchy.

No product models or dynamic materials are allowed in this module.

---

## 2. Scope

This module covers only:

- Scene hierarchy design
- Environment setup (HDRI)
- Base lighting rig
- World grouping
- Root transforms
- Debug helpers (dev only)

Out of scope:

- Product models
- Material logic
- Camera controls
- Animations
- Post-processing
- AI integration

---

## 3. Deliverables

At completion, the project must:

- Render a structured scene graph
- Include realistic environment lighting
- Provide consistent world scale
- Support future extensions
- Maintain stable performance

---

## 4. File Location

All scene graph code must be implemented in:

src/components/canvas/Scene.tsx  
src/components/canvas/Environment.tsx  
src/components/canvas/Lighting.tsx

Optional (dev only):

src/components/canvas/Debug.tsx

No other locations are allowed.

---

## 5. Scene Hierarchy

The scene must follow this hierarchy:

<Canvas>
  <Suspense>
    <SceneRoot>
      <Environment />
      <Lighting />
      <WorldGroup>
        <!-- Product goes here later -->
      </WorldGroup>
      <Helpers /> (dev only)
    </SceneRoot>
  </Suspense>
</Canvas>

Hierarchy rules:

- WorldGroup must isolate transforms
- No global scaling hacks
- Root must remain stable

---

## 6. Environment Setup

Environment must use:

- @react-three/drei Environment
- Preset: studio OR custom HDR
- Low-resolution HDR for performance

Rules:

- No large HDR files (>300KB)
- Must support reflections
- Must be configurable later

---

## 7. Lighting Rig

Lighting must include:

- Key light (directional/spot)
- Fill light (soft ambient)
- Rim/back light
- Optional hemisphere light

All lights must:

- Be physically correct
- Use reasonable intensities
- Avoid overexposure
- Support shadows (optional toggle)

---

## 8. World Scale & Units

The scene must:

- Use meters as base unit
- Assume product size ~1–2 units
- Center product at origin
- Maintain consistent orientation

Rules:

- Y-axis up
- Z-axis forward
- No inverted transforms

---

## 9. Grouping & Transforms

All renderable content must be placed inside:

<group name="world">

Rules:

- No direct placement in scene root
- All scaling in world group
- All rotations normalized

---

## 10. Development Helpers (Dev Only)

Optional helpers may include:

- AxesHelper
- GridHelper
- Stats panel

Rules:

- Must be disabled in production
- Must be environment-gated
- Must not affect layout

---

## 11. Performance Requirements

The scene setup must:

- Avoid unnecessary lights
- Avoid heavy helpers
- Avoid overdraw
- Maintain 60 FPS baseline

No post-processing allowed here.

---

## 12. Error Handling

The scene system must:

- Fail gracefully on missing HDR
- Provide fallback lighting
- Log errors in dev only
- Avoid white screen

---

## 13. Accessibility

The scene container must:

- Provide descriptive ARIA label
- Expose loading status
- Not trap focus

---

## 14. Documentation Standards

All scene-related components must include:

- Purpose
- Hierarchy explanation
- Performance notes

JSDoc required.

---

## 15. Implementation Steps

The engineer must:

1. Design hierarchy
2. Create SceneRoot component
3. Implement Environment
4. Implement Lighting rig
5. Add WorldGroup
6. Add dev helpers
7. Integrate with Canvas
8. Validate hierarchy

---

## 16. Validation Checklist

All must pass:

- Scene renders
- HDR loads
- Lighting works
- No console errors
- Performance stable
- No layout issues

---

## 17. Risks

- Over-lighting
- Incorrect scale
- Bad HDR choice
- Performance drop
- Transform bugs

These must be avoided.

---

## 18. Completion Criteria

Module is complete only when:

- Scene hierarchy stable
- Lighting consistent
- Environment optimized
- Documentation updated

---

## 19. Handoff

After completion:

Proceed to:

Phase 3 — Module 3.3 (GLTF Loader & Product Model Integration)
