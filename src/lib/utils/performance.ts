/**
 * Performance Monitoring Utilities
 *
 * Provides performance monitoring, diagnostics, and optimization utilities
 * for the 3D rendering pipeline.
 *
 * @module lib/utils/performance
 *
 * @remarks
 * Performance Targets:
 * - Maintain 60 FPS on mid-range devices
 * - < 100 draw calls in main scene
 * - < 50MB GPU memory usage
 * - Frame time < 16.67ms
 *
 * Optimization Strategies:
 * - LOD switching based on distance
 * - Frustum culling (handled by Three.js)
 * - Draw call batching via instancing
 * - Material sharing
 * - Geometry disposal
 *
 * Monitoring (Dev Only):
 * - FPS counter
 * - Draw call counter
 * - Memory usage
 * - Frame timing
 */

// ============================================================================
// Types
// ============================================================================

/**
 * Performance metrics snapshot.
 */
export interface PerformanceMetrics {
  /** Current frames per second */
  fps: number
  /** Frame time in milliseconds */
  frameTime: number
  /** Number of draw calls */
  drawCalls: number
  /** Number of triangles rendered */
  triangles: number
  /** Number of geometries in memory */
  geometries: number
  /** Number of textures in memory */
  textures: number
  /** Estimated GPU memory in MB */
  memory: number
}

/**
 * LOD (Level of Detail) configuration.
 */
export interface LODConfig {
  /** High detail distance threshold (closest) */
  high: number
  /** Medium detail distance threshold */
  medium: number
  /** Low detail distance threshold (furthest) */
  low: number
}

/**
 * Performance quality level.
 */
export type QualityLevel = 'high' | 'medium' | 'low'

/**
 * Adaptive quality configuration.
 */
export interface AdaptiveQualityConfig {
  /** Target FPS */
  targetFps: number
  /** Minimum acceptable FPS before downgrade */
  minFps: number
  /** Current quality level */
  currentLevel: QualityLevel
  /** Whether shadows are enabled */
  shadowsEnabled: boolean
  /** Device pixel ratio */
  dpr: number
}

// ============================================================================
// Constants
// ============================================================================

/**
 * Default LOD distance thresholds in world units.
 *
 * @remarks
 * - High: 0-5 units (full detail)
 * - Medium: 5-10 units (reduced detail)
 * - Low: 10+ units (minimal detail)
 */
export const DEFAULT_LOD_CONFIG: LODConfig = {
  high: 5,
  medium: 10,
  low: 20,
} as const

/**
 * Performance thresholds for monitoring.
 */
export const PERFORMANCE_THRESHOLDS = {
  /** Target FPS for smooth animation */
  TARGET_FPS: 60,
  /** Minimum acceptable FPS */
  MIN_FPS: 30,
  /** Maximum frame time in ms */
  MAX_FRAME_TIME: 33.33,
  /** Maximum draw calls for main scene */
  MAX_DRAW_CALLS: 100,
  /** Maximum triangles for main scene */
  MAX_TRIANGLES: 100000,
  /** Memory warning threshold in MB */
  MEMORY_WARNING_MB: 50,
} as const

/**
 * Quality presets for adaptive rendering.
 */
export const QUALITY_PRESETS: Record<QualityLevel, {
  dpr: [number, number]
  shadows: boolean
  antialias: boolean
  envMapIntensity: number
}> = {
  high: {
    dpr: [1, 2],
    shadows: true,
    antialias: true,
    envMapIntensity: 1,
  },
  medium: {
    dpr: [1, 1.5],
    shadows: true,
    antialias: true,
    envMapIntensity: 0.8,
  },
  low: {
    dpr: [1, 1],
    shadows: false,
    antialias: false,
    envMapIntensity: 0.5,
  },
} as const

// ============================================================================
// Performance Monitor
// ============================================================================

/**
 * Performance monitor class for tracking rendering metrics.
 *
 * Collects FPS, frame time, and renderer statistics.
 * Should only be active in development mode.
 *
 * @example
 * ```ts
 * const monitor = new PerformanceMonitor()
 * monitor.begin()
 * // ... render frame ...
 * monitor.end()
 * console.log(monitor.getMetrics())
 * ```
 */
export class PerformanceMonitor {
  private frameCount = 0
  private lastTime = 0
  private fps = 60
  private frameTime = 0
  private frameTimes: number[] = []
  private readonly maxFrameSamples = 60
  private isRunning = false

  /**
   * Starts the performance monitor.
   */
  start(): void {
    this.lastTime = performance.now()
    this.isRunning = true
  }

  /**
   * Stops the performance monitor.
   */
  stop(): void {
    this.isRunning = false
  }

  /**
   * Called at the beginning of each frame.
   */
  begin(): void {
    if (!this.isRunning) return
    this.lastTime = performance.now()
  }

  /**
   * Called at the end of each frame.
   * Updates FPS and frame time calculations.
   */
  end(): void {
    if (!this.isRunning) return

    const now = performance.now()
    this.frameTime = now - this.lastTime
    this.frameTimes.push(this.frameTime)

    if (this.frameTimes.length > this.maxFrameSamples) {
      this.frameTimes.shift()
    }

    this.frameCount++

    // Calculate average FPS from frame times
    if (this.frameTimes.length > 0) {
      const avgFrameTime =
        this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
      this.fps = Math.round(1000 / avgFrameTime)
    }
  }

  /**
   * Gets current FPS.
   */
  getFps(): number {
    return this.fps
  }

  /**
   * Gets current frame time in milliseconds.
   */
  getFrameTime(): number {
    return this.frameTime
  }

  /**
   * Gets average frame time from sample window.
   */
  getAverageFrameTime(): number {
    if (this.frameTimes.length === 0) return 0
    return this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
  }

  /**
   * Checks if performance is below acceptable threshold.
   */
  isPerformanceLow(): boolean {
    return this.fps < PERFORMANCE_THRESHOLDS.MIN_FPS
  }

  /**
   * Resets the monitor.
   */
  reset(): void {
    this.frameCount = 0
    this.fps = 60
    this.frameTime = 0
    this.frameTimes = []
  }
}

// ============================================================================
// Renderer Statistics
// ============================================================================

/**
 * Extracts performance metrics from a Three.js WebGLRenderer.
 *
 * @param renderer - The WebGL renderer
 * @returns Performance metrics
 *
 * @remarks
 * Requires renderer.info to be available.
 * Memory estimation is approximate.
 */
export function getRendererMetrics(renderer: {
  info: {
    render: { calls: number; triangles: number }
    memory: { geometries: number; textures: number }
  }
}): Partial<PerformanceMetrics> {
  const { render, memory } = renderer.info

  return {
    drawCalls: render.calls,
    triangles: render.triangles,
    geometries: memory.geometries,
    textures: memory.textures,
    // Rough memory estimation: ~4 bytes per vertex, ~1MB per 1024x1024 texture
    memory: Math.round(
      (render.triangles * 3 * 4) / (1024 * 1024) +
      memory.textures * 4
    ),
  }
}

// ============================================================================
// LOD Utilities
// ============================================================================

/**
 * Determines the appropriate LOD level based on distance.
 *
 * @param distance - Distance from camera in world units
 * @param config - LOD configuration
 * @returns The appropriate quality level
 *
 * @example
 * ```ts
 * const level = getLODLevel(7.5, DEFAULT_LOD_CONFIG)
 * // Returns 'medium' because 7.5 is between 5 and 10
 * ```
 */
export function getLODLevel(
  distance: number,
  config: LODConfig = DEFAULT_LOD_CONFIG
): QualityLevel {
  if (distance <= config.high) return 'high'
  if (distance <= config.medium) return 'medium'
  return 'low'
}

/**
 * Calculates distance between two points.
 *
 * @param a - First point [x, y, z]
 * @param b - Second point [x, y, z]
 * @returns Distance between points
 */
export function calculateDistance(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): number {
  const dx = a[0] - b[0]
  const dy = a[1] - b[1]
  const dz = a[2] - b[2]
  return Math.sqrt(dx * dx + dy * dy + dz * dz)
}

// ============================================================================
// Adaptive Quality
// ============================================================================

/**
 * Creates an adaptive quality controller.
 *
 * Monitors FPS and adjusts quality settings to maintain performance.
 *
 * @param initialLevel - Starting quality level
 * @returns Adaptive quality controller
 *
 * @example
 * ```ts
 * const quality = createAdaptiveQuality('high')
 * // In render loop:
 * const newSettings = quality.update(currentFps)
 * ```
 */
export function createAdaptiveQuality(
  initialLevel: QualityLevel = 'high'
): {
  update: (fps: number) => { level: QualityLevel; changed: boolean }
  getSettings: () => typeof QUALITY_PRESETS[QualityLevel]
  getLevel: () => QualityLevel
  reset: () => void
} {
  let currentLevel = initialLevel
  let lowFpsCount = 0
  let highFpsCount = 0
  const threshold = 30 // Frames before quality change

  return {
    update(fps: number) {
      const previousLevel = currentLevel

      // Track low FPS occurrences
      if (fps < PERFORMANCE_THRESHOLDS.MIN_FPS) {
        lowFpsCount++
        highFpsCount = 0

        if (lowFpsCount > threshold) {
          // Downgrade quality
          if (currentLevel === 'high') currentLevel = 'medium'
          else if (currentLevel === 'medium') currentLevel = 'low'
          lowFpsCount = 0
        }
      } else if (fps >= PERFORMANCE_THRESHOLDS.TARGET_FPS) {
        highFpsCount++
        lowFpsCount = 0

        if (highFpsCount > threshold * 2) {
          // Upgrade quality (slower to upgrade than downgrade)
          if (currentLevel === 'low') currentLevel = 'medium'
          else if (currentLevel === 'medium') currentLevel = 'high'
          highFpsCount = 0
        }
      } else {
        // Reset counters in acceptable range
        lowFpsCount = Math.max(0, lowFpsCount - 1)
        highFpsCount = Math.max(0, highFpsCount - 1)
      }

      return {
        level: currentLevel,
        changed: previousLevel !== currentLevel,
      }
    },

    getSettings() {
      return QUALITY_PRESETS[currentLevel]
    },

    getLevel() {
      return currentLevel
    },

    reset() {
      currentLevel = initialLevel
      lowFpsCount = 0
      highFpsCount = 0
    },
  }
}

// ============================================================================
// Memory Management
// ============================================================================

/**
 * Forces garbage collection hint by nullifying references.
 *
 * @remarks
 * JavaScript doesn't have direct GC control.
 * This function helps by clearing references that may prevent GC.
 */
export function requestGarbageCollection(): void {
  // Trigger a small allocation to hint GC
  if (typeof window !== 'undefined') {
    // Create and discard array to trigger minor GC
    const _ = new Array(1000).fill(0)
    void _
  }
}

/**
 * Checks if memory usage is approaching warning threshold.
 *
 * @param currentMB - Current memory usage in MB
 * @returns True if memory usage is high
 */
export function isMemoryHigh(currentMB: number): boolean {
  return currentMB > PERFORMANCE_THRESHOLDS.MEMORY_WARNING_MB
}

// ============================================================================
// Frame Timing
// ============================================================================

/**
 * Creates a frame time limiter for consistent update rates.
 *
 * Useful for limiting expensive operations to run at lower frequency.
 *
 * @param targetFps - Target update rate
 * @returns Frame limiter functions
 *
 * @example
 * ```ts
 * const limiter = createFrameLimiter(30) // 30 FPS limit
 * useFrame((_, delta) => {
 *   if (limiter.shouldUpdate(delta)) {
 *     // Expensive operation runs at 30 FPS
 *   }
 * })
 * ```
 */
export function createFrameLimiter(targetFps: number): {
  shouldUpdate: (delta: number) => boolean
  reset: () => void
} {
  const interval = 1 / targetFps
  let accumulated = 0

  return {
    shouldUpdate(delta: number) {
      accumulated += delta

      if (accumulated >= interval) {
        accumulated = accumulated % interval
        return true
      }

      return false
    },

    reset() {
      accumulated = 0
    },
  }
}

// ============================================================================
// Development Logging
// ============================================================================

/**
 * Logs performance metrics to console (dev only).
 *
 * @param metrics - Performance metrics to log
 */
export function logPerformanceMetrics(metrics: Partial<PerformanceMetrics>): void {
  if (process.env.NODE_ENV !== 'development') return

  console.log(
    '%c[Performance]',
    'color: #4CAF50; font-weight: bold;',
    `FPS: ${metrics.fps ?? 'N/A'} | ` +
    `Draw Calls: ${metrics.drawCalls ?? 'N/A'} | ` +
    `Triangles: ${metrics.triangles ?? 'N/A'} | ` +
    `Memory: ${metrics.memory ?? 'N/A'}MB`
  )
}

/**
 * Logs a performance warning (dev only).
 *
 * @param message - Warning message
 * @param metrics - Optional metrics to include
 */
export function logPerformanceWarning(
  message: string,
  metrics?: Partial<PerformanceMetrics>
): void {
  if (process.env.NODE_ENV !== 'development') return

  console.warn(
    '%c[Performance Warning]',
    'color: #FF9800; font-weight: bold;',
    message,
    metrics ?? ''
  )
}
