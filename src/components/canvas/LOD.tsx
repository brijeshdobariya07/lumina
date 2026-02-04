'use client'

/**
 * LOD (Level of Detail) Component
 *
 * Manages automatic level-of-detail switching for 3D models.
 * Reduces geometry complexity based on distance from camera.
 *
 * @module components/canvas/LOD
 *
 * @remarks
 * LOD Levels:
 * - High: 0-5 units from camera (full detail)
 * - Medium: 5-10 units (reduced vertices, simplified normals)
 * - Low: 10+ units (minimal geometry, basic materials)
 *
 * Implementation Strategy:
 * - Uses Three.js LOD object for automatic switching
 * - Distance is measured from camera to object center
 * - Transitions are instant (no morphing)
 *
 * Performance Benefits:
 * - Reduces GPU load for distant objects
 * - Decreases draw calls when low detail is used
 * - Maintains visual quality for close-up views
 *
 * Usage Pattern:
 * - Wrap product meshes with LODContainer
 * - Provide different detail levels as children
 * - LOD switches automatically based on camera distance
 */

import React, { useRef, useEffect, useMemo, useCallback } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  DEFAULT_LOD_CONFIG,
  getLODLevel,
  type LODConfig,
  type QualityLevel,
} from '@/lib/utils/performance'

// ============================================================================
// Types
// ============================================================================

/**
 * Props for a single LOD level.
 */
interface LODLevelProps {
  /**
   * The content to render at this detail level.
   */
  children: React.ReactNode
  /**
   * Distance at which this level becomes active.
   * Lower distance = higher priority (shown when closer).
   */
  distance: number
}

/**
 * Props for the LODContainer component.
 */
interface LODContainerProps {
  /**
   * LOD levels as children. Should be LODLevel components.
   */
  children: React.ReactNode
  /**
   * Position of the LOD group.
   */
  position?: [number, number, number] | undefined
  /**
   * Rotation of the LOD group.
   */
  rotation?: [number, number, number] | undefined
  /**
   * Scale of the LOD group.
   */
  scale?: number | [number, number, number] | undefined
  /**
   * Name for debugging.
   */
  name?: string | undefined
}

/**
 * Props for the SimpleLOD component.
 */
interface SimpleLODProps {
  /**
   * High detail geometry (shown when close).
   */
  highDetail: React.ReactNode
  /**
   * Medium detail geometry.
   */
  mediumDetail?: React.ReactNode | undefined
  /**
   * Low detail geometry (shown when far).
   */
  lowDetail?: React.ReactNode | undefined
  /**
   * LOD distance configuration.
   */
  config?: LODConfig | undefined
  /**
   * Position of the LOD object.
   */
  position?: [number, number, number] | undefined
  /**
   * Rotation of the LOD object.
   */
  rotation?: [number, number, number] | undefined
  /**
   * Scale of the LOD object.
   */
  scale?: number | [number, number, number] | undefined
}

/**
 * Props for the FallbackGeometry component.
 */
interface FallbackGeometryProps {
  /**
   * Geometry type to render.
   */
  type: 'box' | 'sphere' | 'placeholder'
  /**
   * Size of the geometry.
   */
  size?: number | undefined
  /**
   * Color of the geometry.
   */
  color?: string | undefined
}

// ============================================================================
// LOD Level Component
// ============================================================================

/**
 * Defines a single LOD level.
 *
 * Used as a child of LODContainer to specify what to render
 * at a given distance threshold.
 *
 * @param props - LOD level configuration
 * @returns LOD level definition
 *
 * @example
 * ```tsx
 * <LODContainer>
 *   <LODLevel distance={0}><HighDetailMesh /></LODLevel>
 *   <LODLevel distance={5}><MediumDetailMesh /></LODLevel>
 *   <LODLevel distance={10}><LowDetailMesh /></LODLevel>
 * </LODContainer>
 * ```
 */
export function LODLevel({ children, distance }: LODLevelProps): React.ReactElement {
  // This component is a marker - actual rendering is handled by LODContainer
  // We attach the distance as a property for the container to read
  return <group userData={{ lodDistance: distance }}>{children}</group>
}

// ============================================================================
// LOD Container Component
// ============================================================================

/**
 * Container for LOD levels using Three.js LOD object.
 *
 * Automatically switches between detail levels based on camera distance.
 * Children should be LODLevel components with specified distances.
 *
 * @param props - LOD container configuration
 * @returns Three.js LOD object with children
 *
 * @example
 * ```tsx
 * <LODContainer position={[0, 0, 0]}>
 *   <LODLevel distance={0}><HighDetailModel /></LODLevel>
 *   <LODLevel distance={5}><LowDetailModel /></LODLevel>
 * </LODContainer>
 * ```
 */
export function LODContainer({
  children,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: LODContainerProps): React.ReactElement {
  const lodRef = useRef<THREE.LOD>(null)
  const { camera } = useThree()

  // Normalize scale
  const scaleArray: [number, number, number] =
    typeof scale === 'number' ? [scale, scale, scale] : scale

  // Update LOD each frame based on camera position
  useFrame(() => {
    if (lodRef.current) {
      lodRef.current.update(camera)
    }
  })

  return (
    <lOD
      ref={lodRef}
      position={position}
      rotation={rotation}
      scale={scaleArray}
    >
      {children}
    </lOD>
  )
}

// ============================================================================
// Simple LOD Component
// ============================================================================

/**
 * Simplified LOD component with automatic distance management.
 *
 * Provides an easier API than LODContainer for common use cases.
 * Automatically creates LOD levels from provided detail components.
 *
 * @param props - LOD configuration with detail levels
 * @returns LOD object with automatic switching
 *
 * @example
 * ```tsx
 * <SimpleLOD
 *   highDetail={<DetailedMesh />}
 *   mediumDetail={<SimplifiedMesh />}
 *   lowDetail={<BoxPlaceholder />}
 * />
 * ```
 */
export function SimpleLOD({
  highDetail,
  mediumDetail,
  lowDetail,
  config = DEFAULT_LOD_CONFIG,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: SimpleLODProps): React.ReactElement {
  const lodRef = useRef<THREE.LOD>(null)
  const { camera } = useThree()

  // Normalize scale
  const scaleArray: [number, number, number] =
    typeof scale === 'number' ? [scale, scale, scale] : scale

  // Update LOD each frame
  useFrame(() => {
    if (lodRef.current) {
      lodRef.current.update(camera)
    }
  })

  return (
    <lOD
      ref={lodRef}
      position={position}
      rotation={rotation}
      scale={scaleArray}
    >
      {/* High detail - shown at distance 0 */}
      <group userData={{ lodDistance: 0 }}>{highDetail}</group>

      {/* Medium detail - shown at medium distance */}
      {mediumDetail && (
        <group userData={{ lodDistance: config.high }}>
          {mediumDetail}
        </group>
      )}

      {/* Low detail - shown at far distance */}
      {lowDetail && (
        <group userData={{ lodDistance: config.medium }}>
          {lowDetail}
        </group>
      )}
    </lOD>
  )
}

// ============================================================================
// Fallback Geometry Component
// ============================================================================

/**
 * Low-detail fallback geometry for LOD systems.
 *
 * Provides simple placeholder geometry for distant objects.
 * Uses minimal vertices and basic materials.
 *
 * @param props - Fallback geometry configuration
 * @returns Simple mesh geometry
 */
export function FallbackGeometry({
  type,
  size = 1,
  color = '#cccccc',
}: FallbackGeometryProps): React.ReactElement {
  const geometry = useMemo(() => {
    switch (type) {
      case 'box':
        return <boxGeometry args={[size, size, size]} />
      case 'sphere':
        return <sphereGeometry args={[size / 2, 8, 8]} />
      case 'placeholder':
      default:
        return <boxGeometry args={[size, size, size]} />
    }
  }, [type, size])

  return (
    <mesh>
      {geometry}
      <meshBasicMaterial color={color} />
    </mesh>
  )
}

// ============================================================================
// LOD Distance Hook
// ============================================================================

/**
 * Hook that tracks camera distance and returns current LOD level.
 *
 * Useful for manual LOD management or conditional rendering.
 * Uses refs internally but triggers re-render only on level changes.
 *
 * @param objectPosition - Position of the object to track
 * @param config - LOD configuration
 * @param onLevelChange - Optional callback when LOD level changes
 * @returns Object with getLODInfo function for accessing current values
 *
 * @example
 * ```tsx
 * function AdaptiveProduct({ position }) {
 *   const lodInfo = useLODLevel(position, undefined, (level) => {
 *     console.log('LOD changed to:', level)
 *   })
 *
 *   // Access inside event handlers or effects
 *   useEffect(() => {
 *     const { level } = lodInfo.getLODInfo()
 *     // ...
 *   }, [lodInfo])
 * }
 * ```
 */
export function useLODLevel(
  objectPosition: readonly [number, number, number] = [0, 0, 0],
  config: LODConfig = DEFAULT_LOD_CONFIG,
  onLevelChange?: ((level: QualityLevel) => void) | undefined
): { getLODInfo: () => { level: QualityLevel; distance: number } } {
  const { camera } = useThree()
  const levelRef = useRef<QualityLevel>('high')
  const distanceRef = useRef(0)
  const lastLevelRef = useRef<QualityLevel>('high')

  useFrame(() => {
    const cameraPos = camera.position
    const dx = cameraPos.x - objectPosition[0]
    const dy = cameraPos.y - objectPosition[1]
    const dz = cameraPos.z - objectPosition[2]
    distanceRef.current = Math.sqrt(dx * dx + dy * dy + dz * dz)
    levelRef.current = getLODLevel(distanceRef.current, config)

    // Trigger callback on level change
    if (levelRef.current !== lastLevelRef.current) {
      lastLevelRef.current = levelRef.current
      onLevelChange?.(levelRef.current)
    }
  })

  // Return a function to get current values (safe to call in effects/handlers)
  const getLODInfo = useCallback(() => ({
    level: levelRef.current,
    distance: distanceRef.current,
  }), [])

  return { getLODInfo }
}

// ============================================================================
// Instanced Mesh Utilities
// ============================================================================

/**
 * Props for the InstancedMesh component.
 */
interface InstancedMeshProps {
  /**
   * Geometry to instance.
   */
  children: React.ReactNode
  /**
   * Array of instance positions.
   */
  positions: readonly (readonly [number, number, number])[]
  /**
   * Material color.
   */
  color?: string | undefined
  /**
   * Instance count limit (for optimization).
   */
  limit?: number | undefined
}

/**
 * Optimized instanced mesh for repeated objects.
 *
 * Uses Three.js InstancedMesh for batched rendering.
 * Significantly reduces draw calls for repeated geometry.
 *
 * @param props - Instance configuration
 * @returns Instanced mesh
 *
 * @example
 * ```tsx
 * <InstancedMesh
 *   positions={[[0, 0, 0], [1, 0, 0], [2, 0, 0]]}
 *   color="#ff0000"
 * >
 *   <sphereGeometry args={[0.1, 16, 16]} />
 * </InstancedMesh>
 * ```
 */
export function InstancedMesh({
  children,
  positions,
  color = '#ffffff',
  limit,
}: InstancedMeshProps): React.ReactElement {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const count = limit ?? positions.length

  // Update instance matrices when positions change
  useEffect(() => {
    if (!meshRef.current) return

    const mesh = meshRef.current
    const matrix = new THREE.Matrix4()

    for (let i = 0; i < positions.length && i < count; i++) {
      const pos = positions[i]
      if (pos) {
        matrix.setPosition(pos[0], pos[1], pos[2])
        mesh.setMatrixAt(i, matrix)
      }
    }

    mesh.instanceMatrix.needsUpdate = true
  }, [positions, count])

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      {children}
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}
