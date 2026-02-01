'use client'

/**
 * Canvas Wrapper Component
 *
 * Client-side wrapper that handles dynamic import of the CanvasContainer.
 * Required because `ssr: false` in next/dynamic cannot be used in Server Components.
 *
 * @module components/canvas/CanvasWrapper
 */

import dynamic from 'next/dynamic'
import type { ReactNode } from 'react'

// ============================================================================
// Types
// ============================================================================

interface CanvasWrapperProps {
  /**
   * 3D content to render inside the scene.
   */
  children?: ReactNode
  /**
   * Optional CSS class name for the container.
   */
  className?: string
  /**
   * Accessible label for the 3D canvas.
   */
  ariaLabel?: string
}

// ============================================================================
// Loading Placeholder
// ============================================================================

function CanvasLoadingPlaceholder(): React.ReactElement {
  return (
    <div className="flex h-full w-full items-center justify-center bg-neutral-100">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <span className="text-sm text-neutral-500">Loading 3D viewer...</span>
      </div>
    </div>
  )
}

// ============================================================================
// Dynamic Import
// ============================================================================

/**
 * Dynamic import for CanvasContainer with SSR disabled.
 * R3F requires browser APIs (WebGL, canvas) not available during SSR.
 */
const CanvasContainer = dynamic(
  () => import('./CanvasContainer').then((mod) => mod.CanvasContainer),
  {
    ssr: false,
    loading: () => <CanvasLoadingPlaceholder />,
  }
)

// ============================================================================
// Canvas Wrapper Component
// ============================================================================

/**
 * Client-side wrapper for the 3D canvas.
 *
 * This component exists to enable dynamic import with `ssr: false`
 * which is required for React Three Fiber but cannot be done in Server Components.
 *
 * @param props - Wrapper props passed to CanvasContainer
 * @returns Dynamically imported CanvasContainer
 */
export function CanvasWrapper({
  children,
  className = '',
  ariaLabel = '3D Product Viewer',
}: CanvasWrapperProps): React.ReactElement {
  return (
    <CanvasContainer className={className} ariaLabel={ariaLabel}>
      {children}
    </CanvasContainer>
  )
}
