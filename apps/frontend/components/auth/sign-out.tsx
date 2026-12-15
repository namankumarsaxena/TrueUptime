"use client"
import { LogOut } from "lucide-react"
import { useState } from "react"
import { request } from "@/lib/client"

export default function SignOut() {
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  async function logout() {
    setPending(true)
    try {
      await request("session", { action: "logout" })
      window.location.replace("/")
    } catch {
      setFailed(true)
      setPending(false)
    }
  }
  return (
    <button className="logout" onClick={logout} disabled={pending}>
      <LogOut />
      {failed ? "Retry sign out" : "Sign out"}
    </button>
  )
}
