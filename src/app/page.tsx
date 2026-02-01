import { Suspense } from 'react'

function CanvasPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center bg-neutral-100">
      <p className="text-neutral-500">3D Canvas</p>
    </div>
  )
}

function ChatPanelPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center border-l border-neutral-200 bg-white">
      <p className="text-neutral-500">Chat Panel</p>
    </div>
  )
}

function ConfigPanelPlaceholder() {
  return (
    <div className="flex h-full items-center justify-center border-l border-neutral-200 bg-white">
      <p className="text-neutral-500">Config Panel</p>
    </div>
  )
}

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      {/* Header */}
      <header className="flex h-14 shrink-0 items-center border-b border-neutral-200 bg-white px-4">
        <h1 className="text-lg font-semibold">Lumina</h1>
      </header>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* 3D Canvas Area */}
        <section className="flex-1" aria-label="3D Product Viewer">
          <Suspense fallback={<CanvasPlaceholder />}>
            <CanvasPlaceholder />
          </Suspense>
        </section>

        {/* Side Panels */}
        <aside className="hidden w-80 flex-col lg:flex" aria-label="Controls">
          {/* Chat Panel */}
          <div className="flex-1 overflow-hidden">
            <Suspense fallback={<ChatPanelPlaceholder />}>
              <ChatPanelPlaceholder />
            </Suspense>
          </div>

          {/* Config Panel */}
          <div className="h-64 shrink-0 border-t border-neutral-200">
            <Suspense fallback={<ConfigPanelPlaceholder />}>
              <ConfigPanelPlaceholder />
            </Suspense>
          </div>
        </aside>
      </div>
    </main>
  )
}
