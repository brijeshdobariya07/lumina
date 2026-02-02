'use client'

/**
 * Materials Component
 *
 * PBR material system with smooth transitions for 3D product rendering.
 * Maps configuration state to visual appearance using MeshStandardMaterial.
 *
 * @module components/canvas/Materials
 *
 * @remarks
 * Supported Material Types:
 * - plastic: Low metalness, medium roughness, standard reflections
 * - metal: High metalness, low roughness, strong reflections
 * - wood: No metalness, high roughness, minimal reflections
 * - fabric: No metalness, very high roughness, no reflections
 * - glass: Low metalness, very low roughness, strong reflections
 * - ceramic: No metalness, low-medium roughness, moderate reflections
 *
 * Visual Intent:
 * - Realistic PBR rendering with environment reflections
 * - Smooth interpolated transitions between states
 * - No abrupt visual changes
 *
 * Performance Notes:
 * - Materials are memoized and reused
 * - No per-frame allocations in steady state
 * - Color objects are reused for lerping
 */

import React, { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { MaterialType } from '@/types/config'
import {
  mapConfigToMaterial,
  getSmoothingAlpha,
  lerp,
  approximately,
  type MaterialProperties,
} from '@/lib/utils/material'

// ============================================================================
// Types
// ============================================================================

/**
 * Props for the ProductMaterial component.
 */
interface ProductMaterialProps {
  /**
   * Product color as hex string.
   * @default '#3B82F6'
   */
  color?: string | undefined
  /**
   * Material type preset.
   * @default 'plastic'
   */
  material?: MaterialType | undefined
  /**
   * Surface roughness override (0-1).
   */
  roughness?: number | undefined
  /**
   * Metalness override (0-1).
   */
  metalness?: number | undefined
  /**
   * Ref to attach the material to.
   */
  materialRef?: React.RefObject<THREE.MeshStandardMaterial | null> | undefined
}

/**
 * Props for the AnimatedMaterial component.
 */
interface AnimatedMaterialProps {
  /**
   * Target material properties to animate towards.
   */
  target: MaterialProperties
  /**
   * Optional ref for external access.
   */
  materialRef?: React.RefObject<THREE.MeshStandardMaterial | null> | undefined
}

// ============================================================================
// Hooks
// ============================================================================

/**
 * Hook that returns memoized material properties from config.
 *
 * @param config - Material configuration
 * @returns Computed material properties
 */
export function useMaterialProperties(
  color: string | undefined,
  material: MaterialType | undefined,
  roughness: number | undefined,
  metalness: number | undefined
): MaterialProperties {
  return useMemo(
    () => mapConfigToMaterial({ color, material, roughness, metalness }),
    [color, material, roughness, metalness]
  )
}

/**
 * Hook for smooth material property transitions.
 *
 * Uses exponential smoothing with useFrame for frame-rate
 * independent interpolation.
 *
 * @param materialRef - Reference to the material
 * @param target - Target properties to animate towards
 */
export function useMaterialTransition(
  materialRef: React.RefObject<THREE.MeshStandardMaterial | null>,
  target: MaterialProperties
): void {
  // Reusable color objects for lerping (no allocations per frame)
  const targetColor = useRef(new THREE.Color(target.color))
  const currentColor = useRef(new THREE.Color(target.color))

  // Track if we need to animate
  const needsUpdate = useRef(false)

  // Update target color when it changes
  useEffect(() => {
    targetColor.current.set(target.color)
    needsUpdate.current = true
  }, [target.color])

  // Mark for update when numeric properties change
  useEffect(() => {
    needsUpdate.current = true
  }, [target.roughness, target.metalness, target.envMapIntensity])

  // Animate properties each frame
  useFrame((_, delta) => {
    const material = materialRef.current
    if (!material) return

    // Skip if no update needed
    if (!needsUpdate.current) return

    const alpha = getSmoothingAlpha(delta)
    let stillAnimating = false

    // Interpolate color
    currentColor.current.lerp(targetColor.current, alpha)
    if (!currentColor.current.equals(targetColor.current)) {
      material.color.copy(currentColor.current)
      stillAnimating = true
    } else {
      material.color.copy(targetColor.current)
    }

    // Interpolate roughness
    if (!approximately(material.roughness, target.roughness)) {
      material.roughness = lerp(material.roughness, target.roughness, alpha)
      stillAnimating = true
    } else {
      material.roughness = target.roughness
    }

    // Interpolate metalness
    if (!approximately(material.metalness, target.metalness)) {
      material.metalness = lerp(material.metalness, target.metalness, alpha)
      stillAnimating = true
    } else {
      material.metalness = target.metalness
    }

    // Interpolate environment map intensity
    if (!approximately(material.envMapIntensity, target.envMapIntensity)) {
      material.envMapIntensity = lerp(
        material.envMapIntensity,
        target.envMapIntensity,
        alpha
      )
      stillAnimating = true
    } else {
      material.envMapIntensity = target.envMapIntensity
    }

    // Stop animating when done
    needsUpdate.current = stillAnimating
  })
}

// ============================================================================
// Components
// ============================================================================

/**
 * Animated PBR material with smooth property transitions.
 *
 * Uses MeshStandardMaterial with exponential smoothing for
 * all property changes. Transitions are frame-rate independent.
 *
 * @param props - Animation target properties
 * @returns MeshStandardMaterial JSX element
 *
 * @example
 * ```tsx
 * <mesh>
 *   <boxGeometry />
 *   <AnimatedMaterial target={{ color: '#FF0000', roughness: 0.5, metalness: 0.8, envMapIntensity: 1 }} />
 * </mesh>
 * ```
 */
export function AnimatedMaterial({
  target,
  materialRef: externalRef,
}: AnimatedMaterialProps): React.ReactElement {
  const internalRef = useRef<THREE.MeshStandardMaterial>(null)
  const materialRef = externalRef ?? internalRef

  // Apply smooth transitions
  useMaterialTransition(materialRef, target)

  return (
    <meshStandardMaterial
      ref={materialRef}
      color={target.color}
      roughness={target.roughness}
      metalness={target.metalness}
      envMapIntensity={target.envMapIntensity}
    />
  )
}

/**
 * Product material component that maps config to PBR material.
 *
 * Combines configuration mapping with smooth transitions.
 * This is the primary material component for product rendering.
 *
 * @param props - Product material configuration
 * @returns Animated MeshStandardMaterial
 *
 * @example
 * ```tsx
 * <mesh>
 *   <boxGeometry />
 *   <ProductMaterial
 *     color="#FF0000"
 *     material="metal"
 *     roughness={0.3}
 *     metalness={0.9}
 *   />
 * </mesh>
 * ```
 */
export function ProductMaterial({
  color,
  material,
  roughness,
  metalness,
  materialRef,
}: ProductMaterialProps): React.ReactElement {
  // Compute target properties from config
  const target = useMaterialProperties(color, material, roughness, metalness)

  return <AnimatedMaterial target={target} materialRef={materialRef} />
}

// ============================================================================
// Mesh with Material
// ============================================================================

/**
 * Props for ConfigurableMesh component.
 */
interface ConfigurableMeshProps {
  /**
   * Mesh geometry (React Three Fiber element).
   */
  children: React.ReactNode
  /**
   * Product color as hex string.
   */
  color?: string | undefined
  /**
   * Material type preset.
   */
  material?: MaterialType | undefined
  /**
   * Surface roughness override (0-1).
   */
  roughness?: number | undefined
  /**
   * Metalness override (0-1).
   */
  metalness?: number | undefined
  /**
   * Mesh position.
   */
  position?: [number, number, number] | undefined
  /**
   * Mesh rotation.
   */
  rotation?: [number, number, number] | undefined
  /**
   * Mesh scale.
   */
  scale?: number | [number, number, number] | undefined
  /**
   * Mesh name for identification.
   */
  name?: string | undefined
  /**
   * Whether mesh casts shadows.
   */
  castShadow?: boolean | undefined
  /**
   * Whether mesh receives shadows.
   */
  receiveShadow?: boolean | undefined
  /**
   * Click handler.
   */
  onClick?: ((event: THREE.Event) => void) | undefined
  /**
   * Pointer over handler.
   */
  onPointerOver?: ((event: THREE.Event) => void) | undefined
  /**
   * Pointer out handler.
   */
  onPointerOut?: ((event: THREE.Event) => void) | undefined
}

/**
 * Mesh with configurable PBR material and smooth transitions.
 *
 * Convenience component that combines a mesh with the ProductMaterial.
 * Useful for creating configurable product parts.
 *
 * @param props - Mesh and material configuration
 * @returns Mesh with animated material
 *
 * @example
 * ```tsx
 * <ConfigurableMesh
 *   color="#3B82F6"
 *   material="plastic"
 *   roughness={0.5}
 *   castShadow
 * >
 *   <boxGeometry args={[1, 1, 1]} />
 * </ConfigurableMesh>
 * ```
 */
export function ConfigurableMesh({
  children,
  color,
  material,
  roughness,
  metalness,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale,
  name = 'configurable-mesh',
  castShadow = false,
  receiveShadow = false,
  onClick,
  onPointerOver,
  onPointerOut,
}: ConfigurableMeshProps): React.ReactElement {
  const scaleArray: [number, number, number] = typeof scale === 'number'
    ? [scale, scale, scale]
    : scale ?? [1, 1, 1]

  // Build event handlers object, only including defined handlers
  const eventHandlers: Record<string, (event: THREE.Event) => void> = {}
  if (onClick) eventHandlers.onClick = onClick
  if (onPointerOver) eventHandlers.onPointerOver = onPointerOver
  if (onPointerOut) eventHandlers.onPointerOut = onPointerOut

  return (
    <mesh
      name={name}
      position={position}
      rotation={rotation}
      scale={scaleArray}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      {...eventHandlers}
    >
      {children}
      <ProductMaterial
        color={color}
        material={material}
        roughness={roughness}
        metalness={metalness}
      />
    </mesh>
  )
}
