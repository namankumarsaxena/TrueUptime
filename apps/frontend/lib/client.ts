export async function request<T>(
  path: string,
  body?: object,
  signal?: AbortSignal
): Promise<T> {
  let response: Response
  try {
    response = await fetch("/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: signal
        ? AbortSignal.any([signal, AbortSignal.timeout(16000)])
        : AbortSignal.timeout(16000),
    })
  } catch {
    throw new Error("Connection lost. Check your network and try again.")
  }
  if (response.status === 401 && path !== "session") {
    window.location.replace("/?expired=1")
    throw new Error("Session expired.")
  }
  const result = await response.json().catch(() => null)
  if (!response.ok || !result)
    throw new Error(result?.message || "Service unavailable. Please try again.")
  return result as T
}
