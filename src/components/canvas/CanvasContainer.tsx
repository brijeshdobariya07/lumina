'use client'

/**
 * Canvas Container Component
 *
 * Wrapper component for the 3D canvas providing:
 * - Error boundary for WebGL failures
 * - Suspense fallback for initial load
 * - Accessible container with ARIA attributes
 * - Responsive layout integration
 *
 * @module components/canvas/CanvasContainer
 *
 * @remarks
 * This component should be used to mount the Scene component in the app.
 * It handles all edge cases around 3D rendering failures gracefully.
 *
 * Performance Notes:
 * - Error boundary is lightweight and doesn't impact render performance
 * - Suspense fallback is minimal to allow fast initial paint
 */

import React, { Component, Suspense, type ReactNode } from 'react'
import { Scene } from './Scene'

// ============================================================================
// Types
// ============================================================================

interface CanvasContainerProps {
  /**
   * 3D content to render inside the scene.
   * Must be R3F-compatible components.
   */
  children?: ReactNode
  /**
   * Optional CSS class name for the container.
   */
  className?: string
  /**
   * Accessible label for the 3D canvas.
   * Defaults to '3D Product Viewer'.
   */
  ariaLabel?: string
}

interface CanvasErrorBoundaryProps {
  children: ReactNode
  fallback: ReactNode
}

interface CanvasErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

// ============================================================================
// Error Boundary
// ============================================================================

/**
 * Error boundary specifically for 3D canvas errors.
 *
 * Catches WebGL context loss, shader compilation errors,
 * and other Three.js/R3F related failures.
 *
 * @remarks
 * Logs errors only in development mode to avoid console noise in production.
 */
class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  constructor(props: CanvasErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log error details in development only
    if (process.env.NODE_ENV === 'development') {
      console.error('[CanvasErrorBoundary] 3D rendering error:', error)
      console.error('[CanvasErrorBoundary] Component stack:', errorInfo.componentStack)
    }
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

// ============================================================================
// Fallback Components
// ============================================================================

/**
 * Loading fallback shown while the canvas is initializing.
 * Kept minimal for fast initial paint.
 */
function CanvasLoadingFallback(): React.ReactElement {
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-neutral-100"
      role="status"
      aria-label="Loading 3D viewer"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <span className="text-sm text-neutral-500">Loading 3D viewer...</span>
      </div>
    </div>
  )
}

/**
 * Error fallback shown when WebGL or canvas rendering fails.
 * Provides user-friendly message and potential recovery action.
 */
function CanvasErrorFallback(): React.ReactElement {
  return (
    <div
      className="flex h-full w-full items-center justify-center bg-neutral-100"
      role="alert"
      aria-label="3D viewer error"
    >
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
          <svg
            className="h-6 w-6 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <div>
          <h3 className="text-lg font-medium text-neutral-900">
            Unable to load 3D viewer
          </h3>
          <p className="mt-1 text-sm text-neutral-500">
            Your browser may not support WebGL or the graphics context was lost.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2"
        >
          Reload page
        </button>
      </div>
    </div>
  )
}

// ============================================================================
// Canvas Container Component
// ============================================================================

/**
 * Main container for the 3D canvas.
 *
 * Provides:
 * - Error boundary for graceful failure handling
 * - Suspense for async loading states
 * - Accessible container with ARIA attributes
 * - Responsive layout that fills parent container
 *
 * @param props - Container props
 * @returns Accessible container wrapping the 3D scene
 *
 * @example
 * ```tsx
 * // In a page or layout component
 * <CanvasContainer ariaLabel="Product configurator">
 *   <ProductModel />
 *   <Lighting />
 * </CanvasContainer>
 * ```
 */
export function CanvasContainer({
  children,
  className = '',
  ariaLabel = '3D Product Viewer',
}: CanvasContainerProps): React.ReactElement {
  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`.trim()}
      role="application"
      aria-label={ariaLabel}
      // Allow container to receive keyboard focus for accessibility
      tabIndex={0}
      // Data attribute for testing
      data-testid="canvas-container"
    >
      <CanvasErrorBoundary fallback={<CanvasErrorFallback />}>
        <Suspense fallback={<CanvasLoadingFallback />}>
          <div className="absolute inset-0" data-testid="canvas-ready">
            <Scene>{children}</Scene>
          </div>
        </Suspense>
      </CanvasErrorBoundary>
    </div>
  )
}
