export type Tick = {
  id: string
  region_id: string
  createdAt: string
  response_time_ms: number
  status: "Up" | "Down" | "Unknown"
}
export type Monitor = {
  id: string
  url: string
  ticks: Tick[]
  timeAdded?: string
}
export type State = "Up" | "Down" | "Pending" | "Unknown" | "Stale"

export function stateOf(site: Monitor, now: number): State {
  const tick = site.ticks[0]
  if (!tick) return "Pending"
  // The pusher runs every three minutes. Allow two missed cycles plus one minute.
  if (now - Date.parse(tick.createdAt) > 420000) return "Stale"
  return tick.status
}
export function age(value: string, now: number) {
  const seconds = Math.max(0, Math.floor((now - Date.parse(value)) / 1000))
  if (seconds < 10) return "Just now"
  if (seconds < 60) return seconds + "s ago"
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago"
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago"
  return Math.floor(seconds / 86400) + "d ago"
}
export function normalizeUrl(value: string) {
  try {
    const url = new URL(value.trim())
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !url.hostname ||
      url.href.length > 2048
    )
      return null
    url.hash = ""
    return url.href
  } catch {
    return null
  }
}
export function isMonitor(value: unknown): value is Monitor {
  if (!value || typeof value !== "object") return false
  const item = value as Monitor
  return (
    typeof item.id === "string" &&
    typeof item.url === "string" &&
    Array.isArray(item.ticks) &&
    item.ticks.every(
      (t) =>
        t &&
        typeof t.id === "string" &&
        typeof t.region_id === "string" &&
        Number.isFinite(t.response_time_ms) &&
        Number.isFinite(Date.parse(t.createdAt)) &&
        ["Up", "Down", "Unknown"].includes(t.status)
    )
  )
}
