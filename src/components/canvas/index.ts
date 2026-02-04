/**
 * Canvas Components
 *
 * Exports for 3D canvas-related components.
 *
 * @module components/canvas
 */

export { Scene } from './Scene'
export { CanvasContainer } from './CanvasContainer'
export { CanvasWrapper } from './CanvasWrapper'
export { Environment, type EnvironmentPreset } from './Environment'
export { Lighting } from './Lighting'
export { Debug } from './Debug'
export { Camera, StandaloneControls } from './Camera'
export { Product } from './Product'
export { ProductViewer } from './ProductViewer'
export { ConfiguratorCanvas } from './ConfiguratorCanvas'
export { ConfiguratorContent } from './ConfiguratorContent'
export {
  ProductMaterial,
  AnimatedMaterial,
  ConfigurableMesh,
  useMaterialProperties,
  useMaterialTransition,
} from './Materials'
export {
  PerformanceMonitor,
  usePerformanceStatus,
} from './PerformanceMonitor'
export {
  LODLevel,
  LODContainer,
  SimpleLOD,
  FallbackGeometry,
  InstancedMesh,
  useLODLevel,
} from './LOD'
