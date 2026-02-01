import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4">
      <div className="text-center">
        <h2 className="mb-2 text-xl font-semibold text-neutral-900">Page not found</h2>
        <p className="mb-6 text-neutral-600">The page you are looking for does not exist.</p>
        <Link
          href="/"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}
