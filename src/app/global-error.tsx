'use client'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error: _error, reset }: GlobalErrorProps) {
  return (
    <html lang="en">
      <body>
        <div
          style={{
            display: 'flex',
            minHeight: '100vh',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff',
            padding: '1rem',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <h2
              style={{
                marginBottom: '0.5rem',
                fontSize: '1.25rem',
                fontWeight: 600,
                color: '#171717',
              }}
            >
              Something went wrong
            </h2>
            <p
              style={{
                marginBottom: '1.5rem',
                color: '#525252',
              }}
            >
              A critical error occurred. Please refresh the page.
            </p>
            <button
              onClick={reset}
              style={{
                borderRadius: '0.375rem',
                backgroundColor: '#171717',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
