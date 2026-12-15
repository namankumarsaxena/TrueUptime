"use client"
import { useState, type FormEvent } from "react"
import {
  ArrowRight,
  Eye,
  EyeOff,
  UserRound,
  LockKeyhole,
  LoaderCircle,
} from "lucide-react"
import { request } from "@/lib/client"

export default function AuthForm({ expired }: { expired: boolean }) {
  const [signup, setSignup] = useState(false)
  const [show, setShow] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState(
    expired ? "Your session ended. Sign in again." : ""
  )
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState("")
  function switchMode() {
    setSignup(!signup)
    setError("")
    setNotice("")
    setShow(false)
    setPassword("")
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const username = String(new FormData(event.currentTarget).get("username"))
    if (!username.trim()) {
      setError("Enter your username.")
      return
    }
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await request("session", {
        action: signup ? "signup" : "signin",
        username,
        password,
      })
      if (signup) {
        switchMode()
        setNotice("Account created. Sign in with your new password.")
        setBusy(false)
      } else window.location.replace("/monitors")
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <form className="login" onSubmit={submit}>
      <h2>{signup ? "Create account" : "Welcome back"}</h2>
      <p>
        {signup
          ? "Start monitoring your websites with TrueUptime."
          : "Sign in to your TrueUptime dashboard."}
      </p>
      {notice && (
        <p role="status" className="notice">
          {notice}
        </p>
      )}
      <label htmlFor="username">Username</label>
      <div className="field">
        <UserRound />
        <input
          id="username"
          name="username"
          placeholder="Enter your username"
          autoComplete="username"
          required
        />
      </div>
      <label htmlFor="password">Password</label>
      <div className="field">
        <LockKeyhole />
        <input
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          name="password"
          type={show ? "text" : "password"}
          placeholder={signup ? "At least 8 characters" : "Enter your password"}
          autoComplete={signup ? "new-password" : "current-password"}
          minLength={signup ? 8 : 1}
          required
        />
        <button
          type="button"
          className="icon"
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => setShow(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {signup ? "Create account" : "Sign in"}
        {busy ? <LoaderCircle className="spin" /> : <ArrowRight />}
      </button>
      <div className="switch">
        {signup ? "Already have an account?" : "Don’t have an account?"}{" "}
        <button
          className="link"
          disabled={busy}
          type="button"
          onClick={switchMode}
        >
          {signup ? "Sign in" : "Create account"}
        </button>
      </div>
    </form>
  )
}
