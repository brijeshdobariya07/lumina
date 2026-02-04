# Phase 3 — Module 3.5

## Camera System & User Controls

Status: Completed  
Phase: 3D Rendering Engine  
Module: 3.5  
Priority: Critical

---

## 1. Objective

Implement a stable, intuitive, and performant camera system that allows users to explore the 3D product.

This module enables rotation, zooming, and constrained navigation.

No animation sequences or cinematic cameras are allowed in this module.

---

## 2. Scope

This module covers only:

- Perspective camera setup
- Orbit controls integration
- Zoom and rotation limits
- Damping and smoothing
- Camera state handling
- Responsive behavior

Out of scope:

- Automated camera animations
- Product focus transitions
- AI-driven camera logic
- AR/VR support
- Screenshots/export

---

## 3. Deliverables

At completion, the project must:

- Provide smooth orbit controls
- Prevent disorientation
- Respect product framing
- Support all screen sizes
- Maintain performance

---

## 4. File Location

All camera-related code must be implemented in:

src/components/canvas/Camera.tsx

Optional helpers:

src/lib/utils/camera.ts

No other locations are allowed.

---

## 5. Camera Type

The system must use:

THREE.PerspectiveCamera

Default configuration:

- fov: 40–50
- near: 0.1
- far: 100
- position: [0, 0, 5]

Must be adjustable later.

---

## 6. Orbit Controls

Controls must use:

@react-three/drei OrbitControls

Configuration must include:

- enableRotate: true
- enableZoom: true
- enablePan: false
- enableDamping: true
- dampingFactor: 0.08–0.15
- rotateSpeed: 0.8–1.2
- zoomSpeed: 0.8–1.2

---

## 7. Movement Constraints

Controls must enforce:

Distance:

- minDistance: 3
- maxDistance: 10

Polar angle:

- minPolarAngle: PI / 4
- maxPolarAngle: PI / 1.5

Azimuth:

- No hard clamp (unless required)

No camera flipping allowed.

---

## 8. Framing & Focus

The camera system must:

- Keep product centered
- Avoid clipping
- Maintain visible silhouette
- Adapt to different model sizes

Auto-fit utility may be prepared (not implemented).

---

## 9. Responsive Behavior

The camera must:

- Update on resize
- Adjust aspect ratio
- Preserve framing
- Support DPR changes

No visual stretching.

---

## 10. State Integration

Camera state must:

- Be optionally syncable (future)
- Not pollute main store
- Be isolated
- Be resettable

No persistence in this module.

---

## 11. Performance Requirements

The camera system must:

- Avoid unnecessary updates
- Avoid per-frame reconfig
- Leverage internal controls update
- Maintain 60 FPS

No expensive math in useFrame.

---

## 12. Error Handling

The camera system must:

- Handle null refs safely
- Recover from context loss
- Log in dev only
- Never crash rendering

---

## 13. Accessibility

Controls must:

- Support mouse and touch
- Support trackpad
- Not block keyboard navigation
- Provide fallback (future-ready)

---

## 14. Documentation Standards

All camera components must include:

- Control behavior notes
- Constraint explanation
- Performance notes

JSDoc required.

---

## 15. Implementation Steps

The engineer must:

1. Create camera component
2. Configure PerspectiveCamera
3. Integrate OrbitControls
4. Set constraints
5. Enable damping
6. Handle resize
7. Test interactions
8. Document behavior

---

## 16. Validation Checklist

All must pass:

- Rotation works
- Zoom works
- No flipping
- No clipping
- Responsive resizing
- No console errors

---

## 17. Risks

- Disorienting controls
- Camera clipping
- Overly tight constraints
- Laggy damping
- Performance loss

These must be avoided.

---

## 18. Completion Criteria

Module is complete only when:

- Controls feel natural
- Framing consistent
- Performance verified
- Documentation updated

---

## 19. Handoff

After completion:

Proceed to:

Phase 3 — Module 3.6 (3D Performance Optimization & LOD)
