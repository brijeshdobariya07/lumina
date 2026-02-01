export default function Loading() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Header Skeleton */}
      <div className="flex h-14 shrink-0 items-center border-b border-neutral-200 bg-white px-4">
        <div className="h-6 w-24 animate-pulse rounded bg-neutral-200" />
      </div>

      {/* Content Skeleton */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas Skeleton */}
        <div className="flex flex-1 items-center justify-center bg-neutral-100">
          <div className="h-8 w-32 animate-pulse rounded bg-neutral-200" />
        </div>

        {/* Side Panel Skeleton */}
        <div className="hidden w-80 flex-col border-l border-neutral-200 bg-white lg:flex">
          <div className="flex flex-1 flex-col gap-4 p-4">
            <div className="h-4 w-full animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-3/4 animate-pulse rounded bg-neutral-200" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-neutral-200" />
          </div>
        </div>
      </div>
    </div>
  )
}
