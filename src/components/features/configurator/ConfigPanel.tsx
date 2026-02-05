/**
 * Configuration Panel Component
 *
 * Main panel for manual product configuration.
 * Provides controls for all product properties.
 *
 * @module components/features/configurator/ConfigPanel
 *
 * @remarks
 * Layout Structure:
 * - Sticky header with title and history controls
 * - Collapsible sections for organized controls
 * - Scrollable body
 * - Mobile-responsive design
 *
 * Features:
 * - Real-time preview updates via Zustand
 * - Undo/redo integration
 * - Preset quick-apply
 * - Reset to defaults
 * - Accessible controls
 *
 * @example
 * <ConfigPanel />
 *
 * // With close button
 * <ConfigPanel onClose={() => setOpen(false)} />
 */

'use client'

import type React from 'react'
import { useCallback, useEffect, memo } from 'react'
import { ColorPicker } from './controls/ColorPicker'
import { Slider } from './controls/Slider'
import { Select, type SelectOption } from './controls/Select'
import { Toggle } from './controls/Toggle'
import {
  useConfigPanel,
  useSections,
  useDebouncedValue,
  PRESETS,
  type PresetKey,
} from './hooks'
import { MATERIAL_TYPES, type MaterialType } from '@/types/config'

// ============================================================================
// Types
// ============================================================================

/**
 * ConfigPanel component props.
 */
interface ConfigPanelProps {
  /** Callback to close the panel */
  onClose?: () => void
  /** Custom class names */
  className?: string
}

// ============================================================================
// Constants
// ============================================================================

/** Material options for select */
const MATERIAL_OPTIONS: SelectOption[] = MATERIAL_TYPES.map((type) => ({
  value: type,
  label: type.charAt(0).toUpperCase() + type.slice(1),
}))

/** Available product options */
const PRODUCT_OPTIONS = [
  { key: 'engraving', label: 'Custom Engraving', description: 'Add personalized text' },
  { key: 'gift_wrap', label: 'Gift Wrapping', description: 'Premium packaging' },
  { key: 'express', label: 'Express Finish', description: 'Rush production' },
] as const

// ============================================================================
// Subcomponents
// ============================================================================

/**
 * Panel header with title and controls.
 */
function PanelHeader({
  onClose,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
}: {
  onClose: (() => void) | undefined
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onReset: () => void
}): React.JSX.Element {
  return (
    <header className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
      {/* Title */}
      <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
        Configure
      </h2>

      {/* Controls */}
      <div className="flex items-center gap-1">
        {/* Undo */}
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500"
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
        </button>

        {/* Redo */}
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500"
          aria-label="Redo"
          title="Redo (Ctrl+Y)"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" />
          </svg>
        </button>

        {/* Reset */}
        <button
          type="button"
          onClick={onReset}
          className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500"
          aria-label="Reset to defaults"
          title="Reset"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        {/* Close */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700 transition-all duration-100 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500"
            aria-label="Close panel"
            title="Close"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </header>
  )
}

/**
 * Collapsible section container.
 */
function Section({
  title,
  isOpen,
  onToggle,
  children,
}: {
  title: string
  isOpen: boolean
  onToggle: () => void
  children: React.ReactNode
}): React.JSX.Element {
  const sectionId = `section-${title.toLowerCase().replace(/\s+/g, '-')}`
  const contentId = `${sectionId}-content`

  return (
    <div className="border-b border-gray-200 dark:border-gray-700 last:border-b-0">
      {/* Section header */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={contentId}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors focus:outline-none focus:bg-gray-50 dark:focus:bg-gray-800/50"
      >
        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
          {title}
        </span>
        <svg
          className={`w-5 h-5 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Section content */}
      <div
        id={contentId}
        role="region"
        aria-labelledby={sectionId}
        className={`overflow-hidden transition-all duration-200 ${isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="px-4 pb-4 space-y-4">
          {children}
        </div>
      </div>
    </div>
  )
}

/**
 * Preset button component.
 */
function PresetButton({
  label,
  color,
  isActive,
  onClick,
}: {
  label: string
  color: string
  isActive: boolean
  onClick: () => void
}): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all
        ${isActive
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
        }
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
      `.trim().replace(/\s+/g, ' ')}
      aria-pressed={isActive}
    >
      <div
        className="w-8 h-8 rounded-full border border-gray-200 dark:border-gray-600 shadow-sm"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
        {label}
      </span>
    </button>
  )
}

// ============================================================================
// Main Component
// ============================================================================

/**
 * Configuration panel for manual product customization.
 *
 * @param props - Component props
 * @returns Rendered configuration panel
 */
function ConfigPanelComponent({
  onClose,
  className = '',
}: ConfigPanelProps): React.JSX.Element {
  // Configuration state
  const {
    color,
    material,
    roughness,
    metalness,
    options,
    setColor,
    setMaterial,
    toggleOption,
    resetConfig,
    applyPreset,
    canUndo,
    canRedo,
    undo,
    redo,
  } = useConfigPanel()

  // Debounced sliders for smooth dragging
  const roughnessSlider = useDebouncedValue({
    getValue: (s) => s.config.roughness,
    setValue: (s) => s.setRoughness,
    delay: 100,
  })

  const metalnessSlider = useDebouncedValue({
    getValue: (s) => s.config.metalness,
    setValue: (s) => s.setMetalness,
    delay: 100,
  })

  // Collapsible sections
  const { sections, toggleSection } = useSections({
    presets: true,
    appearance: true,
    surface: true,
    options: false,
  })

  // Keyboard shortcuts for undo/redo
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle when not in input fields
      const target = e.target as HTMLElement
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return
      }

      const isMac = navigator.platform.toUpperCase().includes('MAC')
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey

      // Ctrl/Cmd+Z for undo
      if (ctrlKey && e.key === 'z' && !e.shiftKey && canUndo) {
        e.preventDefault()
        undo()
        return
      }

      // Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y for redo
      if (ctrlKey && ((e.key === 'z' && e.shiftKey) || e.key === 'y') && canRedo) {
        e.preventDefault()
        redo()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [canUndo, canRedo, undo, redo])

  // Handle material change
  const handleMaterialChange = useCallback(
    (value: string) => {
      setMaterial(value as MaterialType)
    },
    [setMaterial]
  )

  // Handle preset selection
  const handlePresetClick = useCallback(
    (preset: PresetKey) => {
      applyPreset(preset)
    },
    [applyPreset]
  )

  // Check if a preset matches current config
  const isPresetActive = useCallback(
    (preset: PresetKey): boolean => {
      const p = PRESETS[preset].config
      return (
        p.color === color &&
        p.material === material &&
        Math.abs(p.roughness - roughness) < 0.05 &&
        Math.abs(p.metalness - metalness) < 0.05
      )
    },
    [color, material, roughness, metalness]
  )

  return (
    <section
      className={`flex flex-col h-full w-full bg-white dark:bg-gray-900 ${className}`}
      aria-label="Product Configuration Panel"
      role="region"
    >
      {/* Header */}
      <PanelHeader
        onClose={onClose}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onReset={resetConfig}
      />

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto">
        {/* Presets Section */}
        <Section
          title="Quick Presets"
          isOpen={sections.presets ?? true}
          onToggle={() => toggleSection('presets')}
        >
          <div className="grid grid-cols-4 gap-2">
            {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
              <PresetButton
                key={key}
                label={PRESETS[key].label}
                color={PRESETS[key].config.color}
                isActive={isPresetActive(key)}
                onClick={() => handlePresetClick(key)}
              />
            ))}
          </div>
        </Section>

        {/* Appearance Section */}
        <Section
          title="Appearance"
          isOpen={sections.appearance ?? true}
          onToggle={() => toggleSection('appearance')}
        >
          <ColorPicker
            label="Color"
            value={color}
            onChange={setColor}
          />

          <Select
            label="Material"
            value={material}
            onChange={handleMaterialChange}
            options={MATERIAL_OPTIONS}
            description="Choose the surface material"
          />
        </Section>

        {/* Surface Section */}
        <Section
          title="Surface Properties"
          isOpen={sections.surface ?? true}
          onToggle={() => toggleSection('surface')}
        >
          <Slider
            label="Roughness"
            value={roughnessSlider.value}
            onChange={roughnessSlider.onChange}
            onCommit={roughnessSlider.onCommit}
            min={0}
            max={1}
            step={0.01}
            description="0% = Glossy, 100% = Matte"
          />

          <Slider
            label="Metalness"
            value={metalnessSlider.value}
            onChange={metalnessSlider.onChange}
            onCommit={metalnessSlider.onCommit}
            min={0}
            max={1}
            step={0.01}
            description="0% = Non-metallic, 100% = Metallic"
          />
        </Section>

        {/* Options Section */}
        <Section
          title="Additional Options"
          isOpen={sections.options ?? false}
          onToggle={() => toggleSection('options')}
        >
          {PRODUCT_OPTIONS.map((opt) => (
            <Toggle
              key={opt.key}
              label={opt.label}
              description={opt.description}
              checked={options[opt.key] ?? false}
              onChange={() => toggleOption(opt.key)}
            />
          ))}
        </Section>
      </div>
    </section>
  )
}

/**
 * Memoized ConfigPanel to prevent unnecessary re-renders.
 */
export const ConfigPanel = memo(ConfigPanelComponent)

ConfigPanel.displayName = 'ConfigPanel'

export default ConfigPanel
