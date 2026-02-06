/**
 * Application Providers
 *
 * Client-side provider wrapper for the application.
 * Wraps children with all required context providers.
 *
 * @module app/providers
 *
 * @remarks
 * Provider Order (outermost to innermost):
 * 1. NuqsAdapter - URL state synchronization
 * 2. FeedbackProvider - Toast, overlay, banner, modal feedback
 * 3. Children
 *
 * Plus feedback UI containers rendered alongside children:
 * - ToastContainer - Toast notifications
 * - GlobalOverlay - Loading overlays
 * - BannerContainer - Status banners
 * - ModalContainer - Modal dialogs
 */

'use client'

import type React from 'react'
import { NuqsAdapter } from 'nuqs/adapters/next/app'
import {
  FeedbackProvider,
  ToastContainer,
  GlobalOverlay,
  BannerContainer,
  ModalContainer,
} from '@/components/ui'

// ============================================================================
// Props
// ============================================================================

interface ProvidersProps {
  children: React.ReactNode
}

// ============================================================================
// Component
// ============================================================================

/**
 * Root providers component.
 *
 * Wraps the application with all required context providers
 * and renders feedback UI containers.
 *
 * @param props - Provider props
 * @returns Provider-wrapped children with feedback UI
 */
export function Providers({ children }: ProvidersProps): React.JSX.Element {
  return (
    <NuqsAdapter>
      <FeedbackProvider defaultToastPosition="top-right">
        {children}
        <ToastContainer />
        <GlobalOverlay />
        <BannerContainer />
        <ModalContainer />
      </FeedbackProvider>
    </NuqsAdapter>
  )
}
