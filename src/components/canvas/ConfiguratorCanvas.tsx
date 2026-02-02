'use client'

/**
 * Configurator Canvas Component
 *
 * Combines the CanvasWrapper with ProductViewer for the main configurator view.
 * This is the primary canvas component used in the application.
 *
 * @module components/canvas/ConfiguratorCanvas
 *
 * @remarks
 * This component assembles the complete 3D configurator scene including:
 * - Canvas with error boundary and suspense
 * - Scene with environment and lighting
 * - Product model with interaction support
 *
 * Use this component in the main page for the full configurator experience.
 */

import React from 'react'
import dynamic from 'next/dynamic'

// ============================================================================
// Types
// ============================================================================

interface ConfiguratorCanvasProps {
  /**
   * Optional CSS class name for the container.
   */
  className?: string
  /**
   * Accessible label for the canvas.
   * @default 'Product configurator 3D view'
   */
  ariaLabel?: string
  /**
   * Callback when a mesh is clicked.
   */
  onMeshClick?: (meshName: string) => void
  /**
   * Callback when pointer enters/exits a mesh.
   */
  onMeshHover?: (meshName: string | null) => void
}

// ============================================================================
// Loading Placeholder
// ============================================================================

function ConfiguratorLoadingPlaceholder(): React.ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center bg-neutral-100">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <span className="text-sm text-neutral-500">Loading 3D configurator...</span>
      </div>
    </div>
  )
}

// ============================================================================
// Dynamic Import
// ============================================================================

/**
 * Dynamic import for the inner configurator content.
 * SSR is disabled because R3F requires browser APIs.
 */
const ConfiguratorContent = dynamic(
  () => import('./ConfiguratorContent').then((mod) => mod.ConfiguratorContent),
  {
    ssr: false,
    loading: () => <ConfiguratorLoadingPlaceholder />,
  }
)

// ============================================================================
// Configurator Canvas Component
// ============================================================================

/**
 * Main configurator canvas component.
 *
 * Renders the complete 3D product configurator with:
 * - Error handling and loading states
 * - Environment and lighting
 * - Interactive product model
 *
 * @param props - Configurator canvas props
 * @returns Complete configurator canvas
 *
 * @example
 * ```tsx
 * <ConfiguratorCanvas
 *   onMeshClick={(name) => selectPart(name)}
 *   onMeshHover={(name) => highlightPart(name)}
 * />
 * ```
 */
export function ConfiguratorCanvas({
  className = '',
  ariaLabel = 'Product configurator 3D view',
  onMeshClick,
  onMeshHover,
}: ConfiguratorCanvasProps): React.ReactElement {
  return (
    <ConfiguratorContent
      className={className}
      ariaLabel={ariaLabel}
      onMeshClick={onMeshClick}
      onMeshHover={onMeshHover}
    />
  )
}
