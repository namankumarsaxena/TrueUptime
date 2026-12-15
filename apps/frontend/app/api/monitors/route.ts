import { isMonitor, normalizeUrl } from "@/lib/monitors"
import { fail, readInput, reply, upstream } from "@/lib/server/api"

export async function GET() {
  const result = await upstream("/websites")
  if (result.error) return result.error
  const sites = result.data.websites
  if (!Array.isArray(sites) || !sites.every(isMonitor))
    return fail("Invalid monitor list.", 502)
  return reply(
    sites.sort(
      (a, b) => Date.parse(b.timeAdded ?? "") - Date.parse(a.timeAdded ?? "")
    )
  )
}

export async function POST(request: Request) {
  const input = await readInput(request)
  if (!input) return fail("Invalid request.", 403)
  const url = typeof input.url === "string" && normalizeUrl(input.url)
  if (!url) return fail("Enter an HTTP or HTTPS URL without credentials.")
  const result = await upstream("/website", { url })
  if (result.error) return result.error
  return typeof result.data.id === "string"
    ? reply({ id: result.data.id }, 201)
    : fail("Invalid monitor ID.", 502)
}
