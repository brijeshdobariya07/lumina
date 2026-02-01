/**
 * Color manipulation utilities.
 */

import { DEFAULT_CONFIG } from '@/types/config'
import type { ProductConfig } from '@/types/config'

/**
 * Validates a hex color string.
 */
export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color)
}

/**
 * Extracts color from config with validation.
 */
export function getConfigColor(config: Pick<ProductConfig, 'color'>): string {
  return isValidHexColor(config.color) ? config.color : DEFAULT_CONFIG.color
}
