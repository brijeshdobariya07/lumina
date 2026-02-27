/**
 * Configurator Integration Component
 *
 * Client-side component that wires all subsystems together.
 * This is the central integration point for the application.
 *
 * @module app/configurator
 *
 * @remarks
 * System Wiring:
 * - Chat → AI Bridge → Validation → Store → 3D
 * - Config Panel → Store → History → URL → AI Context
 * - Undo/Redo → All systems (URL, AI, UI, 3D)
 * - Error → Feedback (toast/overlay)
 *
 * Initialization Sequence:
 * 1. URL → Validate → Store (via useConfigSync/useUrlStateSync)
 * 2. Store → History base (automatic)
 * 3. AI context initialized
 * 4. 3D mounted (via ConfiguratorCanvas)
 * 5. UI panels mounted
 * 6. Interactions enabled
 *
 * State Ownership:
 * - Zustand Store is the single source of truth
 * - UI, AI, URL, 3D all read from store
 * - No system directly mutates another
 *
 * Concurrency:
 * - Lock per active AI job (useAIBridge)
 * - Manual edit cancels active AI (notifyManualEdit)
 * - Serialized mutations via store
 *
 * @example
 * // Used in page.tsx (RSC)
 * <Configurator />
 */

"use client";

import {ConfiguratorCanvas} from "@/components/canvas";
import {ChatPanel} from "@/components/features/ai-chat";
import {ConfigPanel} from "@/components/features/configurator";
import {useToast} from "@/components/ui";
import {useAIBridge} from "@/lib/integration/use-ai-bridge";
import {useConfigSync} from "@/lib/integration/use-config-sync";
import {useHistorySync} from "@/lib/integration/use-history-sync";
import {useConfigStore} from "@/lib/store/config-store";
import type {PartialProductConfig} from "@/types/config";
import type React from "react";
import {Suspense, useCallback} from "react";

// ============================================================================
// Loading Placeholders
// ============================================================================

function CanvasLoadingPlaceholder(): React.JSX.Element
{
  return (
    <div className="flex h-full items-center justify-center bg-neutral-100">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <span className="text-sm text-neutral-500">Loading 3D viewer...</span>
      </div>
    </div>
  );
}

function ChatPanelPlaceholder(): React.JSX.Element
{
  return (
    <div className="flex h-full items-center justify-center border-l border-neutral-200 bg-white">
      <div className="flex flex-col items-center gap-2">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <p className="text-sm text-neutral-500">Loading chat...</p>
      </div>
    </div>
  );
}

function ConfigPanelPlaceholder(): React.JSX.Element
{
  return (
    <div className="flex h-full items-center justify-center border-l border-neutral-200 bg-white">
      <div className="flex flex-col items-center gap-2">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600" />
        <p className="text-sm text-neutral-500">Loading controls...</p>
      </div>
    </div>
  );
}

// ============================================================================
// Configurator Component
// ============================================================================

/**
 * Main configurator integration component.
 *
 * Wires all subsystems together:
 * - AI Bridge for chat → AI → store pipeline
 * - Config Sync for store ↔ URL bidirectional sync
 * - History Sync for undo/redo propagation
 * - Error → Toast feedback routing
 * - Mesh interaction → Store (selectPart/hoverPart)
 *
 * @returns Complete configurator UI
 */
export function Configurator(): React.JSX.Element
{
  const {showToast} = useToast();

  // Store actions for mesh interaction
  const selectPart = useConfigStore((s) => s.selectPart);
  const hoverPart = useConfigStore((s) => s.hoverPart);

  // ========================================================================
  // AI Bridge Integration
  // ========================================================================

  const {notifyManualEdit} = useAIBridge({
    onConfigApplied: useCallback(
      (config: PartialProductConfig) =>
      {
        const parts: string[] = [];
        if(config.color)
        {
          parts.push("color");
        }
        if(config.material)
        {
          parts.push("material");
        }
        if(config.roughness !== undefined)
        {
          parts.push("roughness");
        }
        if(config.metalness !== undefined)
        {
          parts.push("metalness");
        }
        if(config.variant)
        {
          parts.push("variant");
        }

        const summary = parts.length > 0 ? `Updated: ${parts.join(", ")}` : "Configuration updated";

        showToast({
          message: summary,
          type: "success",
          duration: 3000
        });
      },
      [showToast]
    ),
    onError: useCallback(
      (error: Error) =>
      {
        showToast({
          message: error.message || "AI generation failed",
          type: "error",
          duration: 5000
        });
      },
      [showToast]
    )
  });

  // ========================================================================
  // Config Sync Integration (activates URL ↔ Store sync)
  // ========================================================================

  useConfigSync({
    onConfigChange: useCallback(() =>
    {
      // Config changed from any source — AI context auto-updates
      // via the store subscription. No additional action needed here.
    }, [])
  });

  // ========================================================================
  // History Sync Integration
  // ========================================================================

  useHistorySync({
    onHistoryChange: useCallback(
      (type, _config) =>
      {
        if(type === "undo" || type === "redo")
        {
          // Notify AI bridge that config changed externally
          notifyManualEdit();
        }
      },
      [notifyManualEdit]
    )
  });

  // ========================================================================
  // Mesh Interaction Handlers (3D → Store)
  // ========================================================================

  const handleMeshClick = useCallback(
    (meshName: string) =>
    {
      selectPart(meshName);
      // Manual interaction cancels active AI if running
      notifyManualEdit();
    },
    [selectPart, notifyManualEdit]
  );

  const handleMeshHover = useCallback(
    (meshName: string | null) =>
    {
      hoverPart(meshName);
    },
    [hoverPart]
  );

  // ========================================================================
  // Chat Config Applied Handler
  // ========================================================================

  const handleChatConfigApplied = useCallback((_config: PartialProductConfig) =>
  {
    // Config is already applied to store by useChat → useAIStream.
    // Toast feedback is handled by the AI bridge onConfigApplied callback.
  }, []);

  // ========================================================================
  // Render
  // ========================================================================

  return (
    <main className="flex flex-1 flex-col">
      {/* Header */}
      {/*<header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4">*/}
      {/*  <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Lumina</h1>*/}
      {/*  <p className="text-xs text-gray-500 dark:text-gray-400">AI-Powered 3D Configurator</p>*/}
      {/*</header>*/}

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Canvas Area */}
        <section
          className="flex-1"
          aria-label="3D Product Viewer"
        >
          <Suspense fallback={<CanvasLoadingPlaceholder />}>
            <ConfiguratorCanvas
              ariaLabel="Product configurator 3D view"
              onMeshClick={handleMeshClick}
              onMeshHover={handleMeshHover}
            />
          </Suspense>
        </section>

        {/* Side Panels */}
        <aside
          className="hidden w-80 flex-col border-l border-neutral-200 lg:flex"
          aria-label="Controls"
        >
          {/* Chat Panel — flex-1 for remaining space */}
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<ChatPanelPlaceholder />}>
              <ChatPanel onConfigApplied={handleChatConfigApplied} />
            </Suspense>
          </div>

          {/* Config Panel — fixed height at bottom */}
          <div className="h-80 shrink-0 overflow-hidden border-t border-neutral-200">
            <Suspense fallback={<ConfigPanelPlaceholder />}>
              <ConfigPanel />
            </Suspense>
          </div>
        </aside>
      </div>
    </main>
  );
}
