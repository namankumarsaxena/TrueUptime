"use client"
import { useEffect, useState, useCallback } from "react"
import { request } from "@/lib/client"

export function useResource<T>(path: string) {
  const [resource, setResource] = useState<{ data: T; at: number }>()
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((n) => n + 1), [])
  useEffect(() => {
    let current: AbortController | undefined
    async function load() {
      if (current || document.hidden) return
      const controller = new AbortController()
      current = controller
      setLoading(true)
      try {
        const data = await request<T>(path, undefined, controller.signal)
        if (!controller.signal.aborted) {
          setResource({ data, at: Date.now() })
          setError("")
        }
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
        current = undefined
      }
    }
    void load()
    const timer = setInterval(load, 30000)
    document.addEventListener("visibilitychange", load)
    return () => {
      current?.abort()
      clearInterval(timer)
      document.removeEventListener("visibilitychange", load)
    }
  }, [path, revision])
  return {
    data: resource?.data,
    now: resource?.at ?? 0,
    error,
    loading,
    refresh,
  }
}
