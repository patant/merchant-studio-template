'use client'

/**
 * Shown when a page fails. In production Next hides the server's message, so the common causes are listed; `pnpm dev`
 * (the preview) shows the message too.
 */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <h1>The shop could not load</h1>
      <p>Most often one of these:</p>
      <ul>
        <li>A variable in .env.local is missing or wrong (see .env.example).</li>
        <li>
          The Catalog API refused the storefront key: it was rotated on the Store page, or is for another merchant.
        </li>
        <li>The Catalog API could not be reached.</li>
      </ul>
      {process.env.NODE_ENV === 'development' && error instanceof Error && <pre>{error.message}</pre>}
      <button type="button" onClick={retry}>
        Try again
      </button>
    </>
  )
}
