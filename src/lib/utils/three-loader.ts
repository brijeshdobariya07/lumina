/**
 * Three.js Loader Utilities
 *
 * Utility functions for loading and managing 3D assets.
 * Provides helpers for resource cleanup and error handling.
 *
 * @module lib/utils/three-loader
 *
 * @remarks
 * Asset Requirements:
 * - Models must be in .glb format (preferred)
 * - Models should be optimized (<500KB for main model)
 * - Textures should be compressed (<1MB total)
 * - Models must use PBR materials
 * - Models must be centered at origin
 *
 * Cleanup Logic:
 * - All geometries must be disposed on unmount
 * - All materials must be disposed on unmount
 * - Textures are managed by drei's cache
 */

import type * as THREE from 'three'

// ============================================================================
// Types
// ============================================================================

/**
 * Result type for model loading operations.
 */
export interface ModelLoadResult {
  success: boolean
  error?: string
}

/**
 * Options for model disposal.
 */
export interface DisposeOptions {
  /**
   * Whether to dispose geometries.
   * @default true
   */
  geometry?: boolean
  /**
   * Whether to dispose materials.
   * @default true
   */
  materials?: boolean
  /**
   * Whether to dispose textures.
   * @default false (managed by drei cache)
   */
  textures?: boolean
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Default model path for the main product.
 */
export const DEFAULT_MODEL_PATH = '/models/product.glb'

/**
 * List of model paths to preload on app start.
 */
export const PRELOAD_MODELS: string[] = [
  DEFAULT_MODEL_PATH,
]

// ============================================================================
// Disposal Utilities
// ============================================================================

/**
 * Disposes a Three.js material and its textures.
 *
 * @param material - The material to dispose
 * @param disposeTextures - Whether to also dispose textures
 */
export function disposeMaterial(
  material: THREE.Material,
  disposeTextures = false
): void {
  // Dispose textures if requested
  if (disposeTextures && 'map' in material) {
    const mat = material as THREE.MeshStandardMaterial
    mat.map?.dispose()
    mat.normalMap?.dispose()
    mat.roughnessMap?.dispose()
    mat.metalnessMap?.dispose()
    mat.aoMap?.dispose()
    mat.emissiveMap?.dispose()
    mat.envMap?.dispose()
  }

  material.dispose()
}

/**
 * Recursively disposes all resources in a Three.js object.
 *
 * Traverses the object tree and disposes all geometries and materials.
 * Follows Three.js best practices for resource cleanup.
 *
 * @param object - The Three.js object to dispose
 * @param options - Disposal options
 *
 * @example
 * ```ts
 * // In useEffect cleanup
 * useEffect(() => {
 *   return () => {
 *     if (modelRef.current) {
 *       disposeObject(modelRef.current)
 *     }
 *   }
 * }, [])
 * ```
 */
export function disposeObject(
  object: THREE.Object3D,
  options: DisposeOptions = {}
): void {
  const {
    geometry = true,
    materials = true,
    textures = false,
  } = options

  object.traverse((child) => {
    // Dispose geometry
    if (geometry && 'geometry' in child) {
      const mesh = child as THREE.Mesh
      mesh.geometry?.dispose()
    }

    // Dispose materials
    if (materials && 'material' in child) {
      const mesh = child as THREE.Mesh
      const material = mesh.material

      if (Array.isArray(material)) {
        material.forEach((mat) => disposeMaterial(mat, textures))
      } else if (material) {
        disposeMaterial(material, textures)
      }
    }
  })
}

// ============================================================================
// Model Path Utilities
// ============================================================================

/**
 * Validates a model path.
 *
 * @param path - The model path to validate
 * @returns True if the path is valid
 */
export function isValidModelPath(path: string): boolean {
  // Must start with /models/
  if (!path.startsWith('/models/')) {
    return false
  }

  // Must end with .glb or .gltf
  if (!path.endsWith('.glb') && !path.endsWith('.gltf')) {
    return false
  }

  return true
}

/**
 * Gets the model name from a path.
 *
 * @param path - The model path
 * @returns The model name without extension
 *
 * @example
 * ```ts
 * getModelName('/models/product.glb') // 'product'
 * ```
 */
export function getModelName(path: string): string {
  const filename = path.split('/').pop() ?? ''
  return filename.replace(/\.(glb|gltf)$/, '')
}
