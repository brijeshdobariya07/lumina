'use client'

/**
 * Product Component
 *
 * Loads and displays 3D product models using GLTF/GLB format.
 * Provides the foundation for all product visualization in Project Lumina.
 *
 * @module components/canvas/Product
 *
 * @remarks
 * Asset Requirements:
 * - Models must be in .glb format (preferred) or .gltf
 * - Models should be optimized (<500KB for main model)
 * - Textures should be compressed (<1MB total)
 * - Models must use PBR materials
 * - Models must be centered at origin with correct scale
 * - Models must have named meshes for interaction
 *
 * Integration Notes:
 * - Product is inserted into WorldGroup in the scene hierarchy
 * - Supports onClick, onPointerOver, onPointerOut interactions
 * - Uses drei's useGLTF with built-in caching
 * - Preloads models on app start for fast rendering
 *
 * Cleanup Logic:
 * - Geometries and materials are disposed on unmount
 * - drei manages texture caching automatically
 * - No manual cache invalidation required
 *
 * Performance Notes:
 * - Uses preloading to avoid render blocking
 * - Leverages drei's internal cache for fast re-mounting
 * - Minimal memory footprint with proper disposal
 */

import React, { useRef, useEffect, useCallback, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import type * as THREE from 'three'
import { disposeObject } from '@/lib/utils/three-loader'
import type { MaterialType } from '@/types/config'
import { ProductMaterial } from './Materials'

// ============================================================================
// Types
// ============================================================================

/**
 * GLTF result type from useGLTF hook.
 * Contains the loaded scene and metadata.
 */
interface GLTFResult {
  scene: THREE.Group
  nodes: Record<string, THREE.Object3D>
  materials: Record<string, THREE.Material>
}

/**
 * Props for the Product component.
 */
interface ProductProps {
  /**
   * Path to the GLTF/GLB model file.
   * Must be relative to public directory.
   * @default '/models/product.glb'
   */
  modelPath?: string | undefined
  /**
   * Callback when a mesh is clicked.
   * Receives the mesh name.
   */
  onMeshClick?: ((meshName: string) => void) | undefined
  /**
   * Callback when pointer enters a mesh.
   * Receives the mesh name.
   */
  onMeshHover?: ((meshName: string | null) => void) | undefined
  /**
   * Optional position offset.
   * @default [0, 0, 0]
   */
  position?: [number, number, number] | undefined
  /**
   * Optional rotation in radians.
   * @default [0, 0, 0]
   */
  rotation?: [number, number, number] | undefined
  /**
   * Optional uniform scale.
   * @default 1
   */
  scale?: number | undefined
  /**
   * Whether the product is visible.
   * @default true
   */
  visible?: boolean | undefined
  /**
   * Product color as hex string.
   * @default '#3B82F6'
   */
  color?: string | undefined
  /**
   * Material type preset.
   * @default 'plastic'
   */
  materialType?: MaterialType | undefined
  /**
   * Surface roughness override (0-1).
   */
  roughness?: number | undefined
  /**
   * Metalness override (0-1).
   */
  metalness?: number | undefined
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Default model path.
 */
const DEFAULT_MODEL_PATH = '/models/product.glb'

// ============================================================================
// Fallback Component
// ============================================================================

/**
 * Fallback product placeholder shown when model fails to load.
 * Renders a simple box geometry as placeholder with configurable material.
 */
function ProductFallback({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onMeshClick,
  onMeshHover,
  color,
  materialType,
  roughness,
  metalness,
}: Omit<ProductProps, 'modelPath' | 'visible'>): React.ReactElement {
  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      onMeshClick?.('fallback-mesh')
    },
    [onMeshClick]
  )

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      onMeshHover?.('fallback-mesh')
      document.body.style.cursor = 'pointer'
    },
    [onMeshHover]
  )

  const handlePointerOut = useCallback(
    () => {
      onMeshHover?.(null)
      document.body.style.cursor = 'auto'
    },
    [onMeshHover]
  )

  return (
    <group
      name="product-fallback"
      position={position}
      rotation={rotation}
      scale={[scale, scale, scale]}
    >
      {/* Main body with configurable material */}
      <mesh
        name="fallback-mesh"
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <ProductMaterial
          color={color}
          material={materialType}
          roughness={roughness}
          metalness={metalness}
        />
      </mesh>
    </group>
  )
}

// ============================================================================
// Model Loader Component
// ============================================================================

interface ModelLoaderProps extends ProductProps {
  gltf: GLTFResult
}

/**
 * Internal component that renders the loaded GLTF model.
 * Handles mesh traversal, interaction binding, and cleanup.
 */
function ModelLoader({
  gltf,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onMeshClick,
  onMeshHover,
}: ModelLoaderProps): React.ReactElement {
  const groupRef = useRef<THREE.Group>(null)

  // Cleanup on unmount
  useEffect(() => {
    const group = groupRef.current
    return () => {
      if (group) {
        disposeObject(group, {
          geometry: true,
          materials: true,
          textures: false, // Let drei manage texture cache
        })
      }
    }
  }, [])

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      const meshName = event.object.name || 'unnamed-mesh'
      onMeshClick?.(meshName)
    },
    [onMeshClick]
  )

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      const meshName = event.object.name || 'unnamed-mesh'
      onMeshHover?.(meshName)
      document.body.style.cursor = 'pointer'
    },
    [onMeshHover]
  )

  const handlePointerOut = useCallback(
    () => {
      onMeshHover?.(null)
      document.body.style.cursor = 'auto'
    },
    [onMeshHover]
  )

  return (
    <group
      ref={groupRef}
      name="product-model"
      position={position}
      rotation={rotation}
      scale={[scale, scale, scale]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      <primitive object={gltf.scene.clone()} />
    </group>
  )
}

// ============================================================================
// Product Component
// ============================================================================

/**
 * Main product component for loading and displaying 3D models.
 *
 * Loads GLTF/GLB models using drei's useGLTF hook with built-in caching.
 * Provides interaction hooks for mesh selection and hovering.
 * Falls back to placeholder geometry if model fails to load.
 *
 * @param props - Product component props
 * @returns Product mesh group or fallback geometry
 *
 * @example
 * ```tsx
 * // Basic usage with default model
 * <Product />
 *
 * // Custom model with interactions
 * <Product
 *   modelPath="/models/chair.glb"
 *   onMeshClick={(name) => console.log('Clicked:', name)}
 *   onMeshHover={(name) => console.log('Hovering:', name)}
 *   scale={2}
 * />
 * ```
 */
export function Product({
  modelPath = DEFAULT_MODEL_PATH,
  onMeshClick,
  onMeshHover,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  visible = true,
  color,
  materialType,
  roughness,
  metalness,
}: ProductProps): React.ReactElement | null {
  const [loadError, setLoadError] = useState<boolean>(false)

  // Attempt to load the model
  // useGLTF will throw on error, caught by error boundary
  let gltf: GLTFResult | null = null

  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    gltf = useGLTF(modelPath) as GLTFResult
  } catch {
    // Model loading failed, will use fallback
    if (!loadError) {
      setLoadError(true)
      if (process.env.NODE_ENV === 'development') {
        console.warn(`[Product] Failed to load model: ${modelPath}. Using fallback.`)
      }
    }
  }

  if (!visible) {
    return null
  }

  // Show fallback if model failed to load
  if (loadError || !gltf) {
    return (
      <ProductFallback
        position={position}
        rotation={rotation}
        scale={scale}
        onMeshClick={onMeshClick}
        onMeshHover={onMeshHover}
        color={color}
        materialType={materialType}
        roughness={roughness}
        metalness={metalness}
      />
    )
  }

  return (
    <ModelLoader
      gltf={gltf}
      position={position}
      rotation={rotation}
      scale={scale}
      onMeshClick={onMeshClick}
      onMeshHover={onMeshHover}
    />
  )
}

// ============================================================================
// Preload
// ============================================================================

/**
 * Preload the default product model.
 * Call this early in the app lifecycle for optimal loading performance.
 *
 * @remarks
 * Preloading is non-blocking and uses drei's internal cache.
 * The model will be instantly available when Product mounts.
 *
 * @example
 * ```tsx
 * // In a top-level component or layout
 * useEffect(() => {
 *   Product.preload()
 * }, [])
 * ```
 */
Product.preload = (): void => {
  try {
    useGLTF.preload(DEFAULT_MODEL_PATH)
  } catch {
    // Preload failure is non-critical
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Product] Preload failed for:', DEFAULT_MODEL_PATH)
    }
  }
}

/**
 * Preload a specific model path.
 *
 * @param path - Path to the model file
 */
Product.preloadModel = (path: string): void => {
  try {
    useGLTF.preload(path)
  } catch {
    if (process.env.NODE_ENV === 'development') {
      console.warn('[Product] Preload failed for:', path)
    }
  }
}

/**
 * Clear the model cache.
 * Use sparingly as it affects all cached models.
 *
 * @param path - Optional specific path to clear, or all if omitted
 */
Product.clearCache = (path?: string): void => {
  if (path) {
    useGLTF.clear(path)
  } else {
    // Clear all - use with caution
    useGLTF.clear(DEFAULT_MODEL_PATH)
  }
}
