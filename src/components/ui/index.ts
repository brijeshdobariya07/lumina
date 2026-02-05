/**
 * UI Feedback Components Exports
 *
 * Centralized exports for overlay, loader, toast, banner, and modal components.
 *
 * @module components/ui
 */

// Hooks and types
export {
  FeedbackProvider,
  useToast,
  useOverlay,
  useBanner,
  useModal,
  useReducedMotion,
  useFocusTrap,
  type Toast,
  type ToastType,
  type ToastPosition,
  type ToastOptions,
  type Banner,
  type OverlayState,
  type ModalConfig,
} from './hooks'

// Loaders
export {
  Spinner,
  DotsLoader,
  PulseLoader,
  ProgressBar,
  Skeleton,
  InlineLoader,
  type LoaderSize,
} from './Loader'

// Overlay
export {
  Overlay,
  GlobalOverlay,
  LoadingScreen,
} from './Overlay'

// Toast
export { ToastContainer } from './Toast'

// Banner
export {
  StandaloneBanner,
  BannerContainer,
  ConnectivityBanner,
} from './Banner'

// Modal
export {
  Modal,
  ModalContainer,
  ConfirmModal,
} from './Modal'
