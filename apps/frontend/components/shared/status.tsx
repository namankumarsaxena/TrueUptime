import { RefreshCw } from "lucide-react"
import type { State } from "@/lib/monitors"
export function Badge({ state }: { state: State }) {
  return (
    <span className={"badge " + state}>
      <i />
      {state}
    </span>
  )
}
export function Refresh({
  loading,
  refresh,
}: {
  loading: boolean
  refresh: () => void
}) {
  return (
    <button
      className="secondary refresh"
      aria-label="Refresh checks"
      title="Refresh checks"
      onClick={refresh}
      disabled={loading}
    >
      <RefreshCw className={loading ? "spin" : ""} />
    </button>
  )
}
export function Feedback({
  error,
  loading,
  hasData,
  refresh,
}: {
  error: string
  loading: boolean
  hasData: boolean
  refresh: () => void
}) {
  if (error)
    return (
      <div role="alert">
        {error} {hasData && "Showing the last available data. "}
        <button className="link" disabled={loading} onClick={refresh}>
          Retry
        </button>
      </div>
    )
  if (!hasData)
    return (
      <div className="panel waiting" role="status">
        Loading checks…
      </div>
    )
  return null
}
