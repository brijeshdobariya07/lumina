/**
 * Configurator Feature Exports
 *
 * Centralized exports for the configuration panel components.
 *
 * @module components/features/configurator
 */

// Main panel
export { ConfigPanel, default } from './ConfigPanel'

// Controls
export { ColorPicker } from './controls/ColorPicker'
export { Slider } from './controls/Slider'
export { Select, type SelectOption } from './controls/Select'
export { Toggle } from './controls/Toggle'

// Hooks and utilities
export {
  useConfigPanel,
  useDebouncedValue,
  useSections,
  PRESETS,
  type PresetKey,
  type UseDebouncedValueOptions,
  type UseDebouncedValueReturn,
  type SectionState,
} from './hooks'
