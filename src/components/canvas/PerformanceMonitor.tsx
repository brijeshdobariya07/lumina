'use client'

/**
 * Performance Monitor Component
 *
 * Development-only performance monitoring for the 3D scene.
 * Displays FPS, draw calls, triangles, and memory usage.
 *
 * @module components/canvas/PerformanceMonitor
 *
 * @remarks
 * This component is automatically disabled in production builds.
 * It uses drei's built-in Stats component and custom renderer info.
 *
 * Monitoring includes:
 * - FPS counter (top-left overlay)
 * - Draw call count
 * - Triangle count
 * - Memory estimation
 *
 * Performance Impact:
 * - Minimal overhead (~0.1ms per frame)
 * - Stats panel uses requestAnimationFrame
 * - Renderer info queries are lightweight
 */

import React, { useRef, useEffect, useCallback } from 'react'
import { useThree, useFrame } from '@react-three/fiber'
import { Stats } from '@react-three/drei'
import {
  PerformanceMonitor as PerfMonitor,
  getRendererMetrics,
  logPerformanceMetrics,
  logPerformanceWarning,
  PERFORMANCE_THRESHOLDS,
  createFrameLimiter,
} from '@/lib/utils/performance'

// ============================================================================
// Types
// ============================================================================

/**
 * Props for the PerformanceMonitor component.
 */
interface PerformanceMonitorProps {
  /**
   * Whether to show the FPS stats panel.
   * @default true
   */
  showStats?: boolean | undefined
  /**
   * Whether to log performance metrics to console.
   * @default false
   */
  logMetrics?: boolean | undefined
  /**
   * Interval between console logs in seconds.
   * @default 5
   */
  logInterval?: number | undefined
  /**
   * Whether to show warnings when performance is low.
   * @default true
   */
  showWarnings?: boolean | undefined
  /**
   * Custom CSS class for the stats panel.
   */
  className?: string | undefined
}

// ============================================================================
// Components
// ============================================================================

/**
 * Renderer stats display using useFrame.
 *
 * Logs renderer statistics at specified intervals.
 */
function RendererStats({
  logMetrics,
  logInterval,
  showWarnings,
}: {
  logMetrics: boolean
  logInterval: number
  showWarnings: boolean
}): null {
  const { gl } = useThree()
  const monitor = useRef(new PerfMonitor())
  const limiter = useRef(createFrameLimiter(1 / logInterval)) // Log every N seconds

  useEffect(() => {
    const currentMonitor = monitor.current
    currentMonitor.start()
    return () => {
      currentMonitor.stop()
    }
  }, [])

  useFrame((_, delta) => {
    monitor.current.end()
    monitor.current.begin()

    // Log at intervals
    if (logMetrics && limiter.current.shouldUpdate(delta)) {
      const rendererMetrics = getRendererMetrics(gl)
      const fps = monitor.current.getFps()

      logPerformanceMetrics({
        fps,
        frameTime: monitor.current.getFrameTime(),
        ...rendererMetrics,
      })

      // Check for performance warnings
      if (showWarnings) {
        if (fps < PERFORMANCE_THRESHOLDS.MIN_FPS) {
          logPerformanceWarning(`Low FPS detected: ${fps}`, { fps })
        }

        if (
          rendererMetrics.drawCalls &&
          rendererMetrics.drawCalls > PERFORMANCE_THRESHOLDS.MAX_DRAW_CALLS
        ) {
          logPerformanceWarning(
            `High draw call count: ${rendererMetrics.drawCalls}`,
            rendererMetrics
          )
        }

        if (
          rendererMetrics.triangles &&
          rendererMetrics.triangles > PERFORMANCE_THRESHOLDS.MAX_TRIANGLES
        ) {
          logPerformanceWarning(
            `High triangle count: ${rendererMetrics.triangles}`,
            rendererMetrics
          )
        }
      }
    }
  })

  return null
}

/**
 * Performance monitoring component for development.
 *
 * Displays real-time performance metrics including FPS, draw calls,
 * and memory usage. Automatically disabled in production.
 *
 * @param props - Performance monitor configuration
 * @returns Stats panel and monitoring hooks (dev only)
 *
 * @example
 * ```tsx
 * // Basic usage inside Canvas
 * <Canvas>
 *   <PerformanceMonitor />
 *   <Scene>...</Scene>
 * </Canvas>
 *
 * // With console logging
 * <Canvas>
 *   <PerformanceMonitor logMetrics logInterval={10} />
 *   <Scene>...</Scene>
 * </Canvas>
 * ```
 */
export function PerformanceMonitor({
  showStats = true,
  logMetrics = false,
  logInterval = 5,
  showWarnings = true,
}: PerformanceMonitorProps): React.ReactElement | null {
  // Disable in production
  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  return (
    <>
      {/* drei Stats panel - shows FPS in top-left */}
      {showStats && <Stats className="stats-panel" />}

      {/* Renderer statistics logging */}
      <RendererStats
        logMetrics={logMetrics}
        logInterval={logInterval}
        showWarnings={showWarnings}
      />
    </>
  )
}

// ============================================================================
// Adaptive Performance Hook
// ============================================================================

/**
 * Hook for monitoring performance and suggesting quality adjustments.
 *
 * Tracks FPS over time and provides a getter for performance metrics.
 * Use the getter inside event handlers or effects, not during render.
 *
 * @param onQualityChange - Optional callback when quality should change
 * @returns Object with getStatus function for accessing current values
 *
 * @example
 * ```tsx
 * function Scene() {
 *   const perf = usePerformanceStatus((shouldReduce) => {
 *     if (shouldReduce) {
 *       // Lower quality settings
 *     }
 *   })
 *
 *   // Access in effects or handlers
 *   useEffect(() => {
 *     const interval = setInterval(() => {
 *       const { fps } = perf.getStatus()
 *       console.log('Current FPS:', fps)
 *     }, 1000)
 *     return () => clearInterval(interval)
 *   }, [perf])
 * }
 * ```
 */
export function usePerformanceStatus(
  onQualityChange?: ((shouldReduceQuality: boolean) => void) | undefined
): {
  getStatus: () => { fps: number; isLow: boolean; shouldReduceQuality: boolean }
} {
  const monitor = useRef(new PerfMonitor())
  const lowFpsCount = useRef(0)
  const lastShouldReduce = useRef(false)

  useEffect(() => {
    const currentMonitor = monitor.current
    currentMonitor.start()
    return () => {
      currentMonitor.stop()
    }
  }, [])

  useFrame(() => {
    monitor.current.end()
    monitor.current.begin()

    if (monitor.current.getFps() < PERFORMANCE_THRESHOLDS.MIN_FPS) {
      lowFpsCount.current++
    } else {
      lowFpsCount.current = Math.max(0, lowFpsCount.current - 1)
    }

    // Check if quality recommendation changed
    const shouldReduce = lowFpsCount.current > 60
    if (shouldReduce !== lastShouldReduce.current) {
      lastShouldReduce.current = shouldReduce
      onQualityChange?.(shouldReduce)
    }
  })

  // Return a getter function (safe to call in effects/handlers)
  const getStatus = useCallback(() => {
    const fps = monitor.current.getFps()
    const isLow = fps < PERFORMANCE_THRESHOLDS.MIN_FPS
    const shouldReduceQuality = lowFpsCount.current > 60
    return { fps, isLow, shouldReduceQuality }
  }, [])

  return { getStatus }
}
