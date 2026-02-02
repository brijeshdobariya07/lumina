'use client'

/**
 * Configurator Content Component
 *
 * Internal component that renders the actual 3D configurator content.
 * Dynamically imported by ConfiguratorCanvas to ensure client-side only rendering.
 *
 * @module components/canvas/ConfiguratorContent
 */

import React from 'react'
import { CanvasContainer } from './CanvasContainer'
import { ProductViewer } from './ProductViewer'

// ============================================================================
// Types
// ============================================================================

interface ConfiguratorContentProps {
  className?: string | undefined
  ariaLabel?: string | undefined
  onMeshClick?: ((meshName: string) => void) | undefined
  onMeshHover?: ((meshName: string | null) => void) | undefined
}

// ============================================================================
// Configurator Content Component
// ============================================================================

/**
 * Renders the canvas container with product viewer.
 */
export function ConfiguratorContent({
  className = '',
  ariaLabel = 'Product configurator 3D view',
  onMeshClick,
  onMeshHover,
}: ConfiguratorContentProps): React.ReactElement {
  return (
    <CanvasContainer className={className} ariaLabel={ariaLabel}>
      <ProductViewer
        onMeshClick={onMeshClick}
        onMeshHover={onMeshHover}
      />
    </CanvasContainer>
  )
}
