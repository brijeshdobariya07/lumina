/**
 * Screenshot Capture Utilities
 *
 * Captures WebGL canvas content for download and sharing.
 * Uses Three.js renderer capture without third-party libraries.
 *
 * @module lib/utils/screenshot
 *
 * @remarks
 * Module 5.5 - Sharing & Export System
 *
 * Features:
 * - WebGL canvas capture via toDataURL/toBlob
 * - High resolution support (2x-4x)
 * - Optional transparent background
 * - PNG format output
 * - Memory-safe resource cleanup
 *
 * Security Notes:
 * - Only captures the canvas element
 * - No UI overlays included
 * - No external data sent
 *
 * @example
 * const blob = await captureCanvas(canvasElement, { scale: 2 })
 * downloadBlob(blob, 'product-screenshot.png')
 */

import { downloadBlob } from './export'

// ============================================================================
// Types
// ============================================================================

/**
 * Screenshot capture options.
 */
export interface ScreenshotOptions {
  /** Resolution multiplier (1-4, default: 2) */
  scale?: number
  /** Use transparent background (default: false) */
  transparent?: boolean
  /** Image format (default: 'png') */
  format?: 'png' | 'jpeg'
  /** JPEG quality (0-1, only for jpeg format) */
  quality?: number
}

/**
 * Screenshot capture result.
 */
export type ScreenshotResult =
  | { success: true; blob: Blob; dataUrl: string }
  | { success: false; error: string }

// ============================================================================
// Constants
// ============================================================================

/** Maximum resolution scale factor */
const MAX_SCALE = 4

/** Minimum resolution scale factor */
const MIN_SCALE = 1

/** Default resolution scale */
const DEFAULT_SCALE = 2

/** Maximum output dimension (prevent memory issues) */
const MAX_DIMENSION = 8192

// ============================================================================
// Canvas Detection
// ============================================================================

/**
 * Finds the WebGL canvas element in the document.
 *
 * Searches for a canvas with a WebGL context, typically the R3F canvas.
 *
 * @returns Canvas element or null if not found
 */
export function findWebGLCanvas(): HTMLCanvasElement | null {
  const canvases = document.querySelectorAll('canvas')

  for (const canvas of canvases) {
    try {
      const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl')
      if (ctx) return canvas
    } catch {
      // Skip canvases that don't support WebGL
    }
  }

  return null
}

// ============================================================================
// Capture Functions
// ============================================================================

/**
 * Captures a screenshot from a WebGL canvas.
 *
 * @param canvas - Canvas element to capture
 * @param options - Capture options
 * @returns Promise resolving to screenshot result
 *
 * @remarks
 * For high-resolution captures, this function creates an offscreen canvas
 * and scales the content. The original canvas is not modified.
 *
 * @example
 * const canvas = findWebGLCanvas()
 * if (canvas) {
 *   const result = await captureCanvas(canvas, { scale: 2 })
 *   if (result.success) downloadBlob(result.blob, 'screenshot.png')
 * }
 */
export async function captureCanvas(
  canvas: HTMLCanvasElement,
  options: ScreenshotOptions = {}
): Promise<ScreenshotResult> {
  const {
    scale = DEFAULT_SCALE,
    transparent = false,
    format = 'png',
    quality = 0.92,
  } = options

  // Validate scale
  const clampedScale = Math.min(Math.max(Math.round(scale), MIN_SCALE), MAX_SCALE)

  // Calculate output dimensions
  const outputWidth = canvas.width * clampedScale
  const outputHeight = canvas.height * clampedScale

  // Prevent excessively large images
  if (outputWidth > MAX_DIMENSION || outputHeight > MAX_DIMENSION) {
    return {
      success: false,
      error: `Output size too large (${outputWidth}x${outputHeight}). Reduce scale factor.`,
    }
  }

  try {
    // For scale 1 without transparency changes, capture directly
    if (clampedScale === 1 && !transparent) {
      return await captureDirectly(canvas, format, quality)
    }

    // For higher scales, use offscreen canvas
    return await captureScaled(canvas, clampedScale, transparent, format, quality)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown capture error'
    return { success: false, error: `Screenshot failed: ${message}` }
  }
}

/**
 * Captures canvas directly without scaling.
 */
async function captureDirectly(
  canvas: HTMLCanvasElement,
  format: 'png' | 'jpeg',
  quality: number
): Promise<ScreenshotResult> {
  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png'

  // Get data URL
  const dataUrl = canvas.toDataURL(mimeType, quality)

  // Get blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) {
          resolve(b)
        } else {
          reject(new Error('Failed to create image blob'))
        }
      },
      mimeType,
      quality
    )
  })

  return { success: true, blob, dataUrl }
}

/**
 * Captures canvas with scaling using an offscreen canvas.
 */
async function captureScaled(
  sourceCanvas: HTMLCanvasElement,
  scale: number,
  transparent: boolean,
  format: 'png' | 'jpeg',
  quality: number
): Promise<ScreenshotResult> {
  const outputWidth = sourceCanvas.width * scale
  const outputHeight = sourceCanvas.height * scale
  const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/png'

  // Create offscreen canvas
  const offscreen = document.createElement('canvas')
  offscreen.width = outputWidth
  offscreen.height = outputHeight

  const ctx = offscreen.getContext('2d')
  if (!ctx) {
    return { success: false, error: 'Failed to create rendering context' }
  }

  // Set background
  if (!transparent) {
    ctx.fillStyle = '#f5f5f5'
    ctx.fillRect(0, 0, outputWidth, outputHeight)
  }

  // Enable high-quality scaling
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  // Draw source canvas scaled
  ctx.drawImage(sourceCanvas, 0, 0, outputWidth, outputHeight)

  // Get data URL
  const dataUrl = offscreen.toDataURL(mimeType, quality)

  // Get blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    offscreen.toBlob(
      (b) => {
        if (b) {
          resolve(b)
        } else {
          reject(new Error('Failed to create image blob'))
        }
      },
      mimeType,
      quality
    )
  })

  return { success: true, blob, dataUrl }
}

// ============================================================================
// High-Level API
// ============================================================================

/**
 * Takes a screenshot and downloads it.
 *
 * @param options - Screenshot options
 * @param filename - Download filename (default: 'lumina-screenshot.png')
 * @returns Promise resolving to success status and error if any
 */
export async function takeAndDownloadScreenshot(
  options: ScreenshotOptions = {},
  filename = 'lumina-screenshot.png'
): Promise<{ success: boolean; error: string | undefined }> {
  const canvas = findWebGLCanvas()
  if (!canvas) {
    return { success: false, error: 'No 3D canvas found' }
  }

  const result = await captureCanvas(canvas, options)
  if (!result.success) {
    return { success: false, error: result.error }
  }

  downloadBlob(result.blob, filename)
  return { success: true, error: undefined }
}

/**
 * Takes a screenshot and returns the data URL.
 *
 * @param options - Screenshot options
 * @returns Promise resolving to data URL or error
 */
export async function takeScreenshotAsDataUrl(
  options: ScreenshotOptions = {}
): Promise<{ success: true; dataUrl: string } | { success: false; error: string }> {
  const canvas = findWebGLCanvas()
  if (!canvas) {
    return { success: false, error: 'No 3D canvas found' }
  }

  const result = await captureCanvas(canvas, options)
  if (!result.success) {
    return result
  }

  return { success: true, dataUrl: result.dataUrl }
}
