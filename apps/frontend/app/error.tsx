"use client"
import Link from "next/link"
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="empty">
      <h1>Unable to display this page</h1>
      <p>
        Try loading it again. If the problem continues, return to your
        dashboard.
      </p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
      <Link className="link" href="/monitors">
        Back to monitors
      </Link>
    </main>
  )
}
