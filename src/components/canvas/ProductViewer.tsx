'use client'

/**
 * Product Viewer Component
 *
 * Wrapper component that renders the Product inside the canvas.
 * Handles product interactions and preloading.
 *
 * @module components/canvas/ProductViewer
 *
 * @remarks
 * This component is designed to be passed as a child to CanvasWrapper/Scene.
 * It initializes product preloading and manages interaction callbacks.
 */

import React, { useEffect, useCallback } from 'react'
import { Product } from './Product'
import type { MaterialType } from '@/types/config'
import { useRenderConfig } from '@/lib/store/selectors'

// ============================================================================
// Types
// ============================================================================

interface ProductViewerProps {
  /**
   * Path to the product model.
   * @default '/models/product.glb'
   */
  modelPath?: string | undefined
  /**
   * Callback when a mesh is clicked.
   */
  onMeshClick?: ((meshName: string) => void) | undefined
  /**
   * Callback when pointer enters/exits a mesh.
   */
  onMeshHover?: ((meshName: string | null) => void) | undefined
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
// Product Viewer Component
// ============================================================================

/**
 * Renders the product model inside the 3D scene.
 *
 * Handles:
 * - Product preloading on mount
 * - Interaction callbacks for click and hover
 * - Default positioning and scaling
 *
 * @param props - ProductViewer props
 * @returns Product component with configured callbacks
 *
 * @example
 * ```tsx
 * <CanvasWrapper>
 *   <ProductViewer onMeshClick={(name) => console.log(name)} />
 * </CanvasWrapper>
 * ```
 */
export function ProductViewer({
  modelPath,
  onMeshClick,
  onMeshHover,
  color: colorProp,
  materialType: materialTypeProp,
  roughness: roughnessProp,
  metalness: metalnessProp,
}: ProductViewerProps): React.ReactElement {
  // Read from the Zustand store so config panel changes apply to the 3D cube
  const renderConfig = useRenderConfig()

  // Props override store values if provided
  const color = colorProp ?? renderConfig.color
  const materialType = materialTypeProp ?? renderConfig.material
  const roughness = roughnessProp ?? renderConfig.roughness
  const metalness = metalnessProp ?? renderConfig.metalness

  // Preload the product model on mount
  useEffect(() => {
    Product.preload()
  }, [])

  // Handle mesh click
  const handleMeshClick = useCallback(
    (meshName: string) => {
      onMeshClick?.(meshName)
    },
    [onMeshClick]
  )

  // Handle mesh hover
  const handleMeshHover = useCallback(
    (meshName: string | null) => {
      onMeshHover?.(meshName)
    },
    [onMeshHover]
  )

  return (
    <Product
      modelPath={modelPath}
      onMeshClick={handleMeshClick}
      onMeshHover={handleMeshHover}
      position={[0, 0, 0]}
      rotation={[0, 0, 0]}
      scale={1}
      color={color}
      materialType={materialType}
      roughness={roughness}
      metalness={metalness}
    />
  )
}
