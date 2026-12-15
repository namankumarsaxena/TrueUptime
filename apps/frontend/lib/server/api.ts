import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export const SESSION = "tu_session"
export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 12,
}

export function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })
}
export function fail(message: string, status = 400) {
  return reply({ message }, status)
}
export function expired() {
  const res = fail("Please sign in again.", 401)
  res.cookies.delete(SESSION)
  return res
}
export async function readInput(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim() !==
      "application/json" ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return null
  const origin = request.headers.get("origin")
  if (
    !origin ||
    origin !==
      (process.env.FRONTEND_ORIGIN ||
        new URL(request.url).protocol + "//" + request.headers.get("host"))
  )
    return null
  if (Number(request.headers.get("content-length")) > 16384) return null
  const raw = await request.json().catch(() => null)
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null
}

export async function upstream(path: string, body?: object, anonymous = false) {
  const token = (await cookies()).get(SESSION)?.value
  if (!anonymous && !token) return { error: expired() }
  try {
    const base = (process.env.API_BASE_URL || "http://127.0.0.1:3001").replace(
      /\/+$/,
      ""
    )
    const res = await fetch(base + path, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        ...(!anonymous && token ? { Authorization: token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    })
    if (!anonymous && [401, 403].includes(res.status))
      return { error: expired() }
    if (!res.ok) {
      if (res.status === 401)
        return { error: fail("Incorrect username or password.", 401) }
      if (res.status === 409)
        return {
          error: anonymous
            ? fail("This username is already taken.", 409)
            : fail("Monitor not found.", 404),
        }
      if (res.status === 429)
        return { error: fail("Too many requests. Try again shortly.", 429) }
      return {
        error:
          res.status >= 500
            ? fail("Monitoring service unavailable. Try again shortly.", 502)
            : fail("Check the details and try again."),
      }
    }
    const data: unknown = await res.json()
    if (!data || typeof data !== "object")
      return { error: fail("Invalid service response.", 502) }
    return { data: data as Record<string, unknown> }
  } catch {
    return {
      error: fail("Could not reach the monitoring service. Please retry.", 503),
    }
  }
}
