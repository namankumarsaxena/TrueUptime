"use client"
import { useRef, useState, type FormEvent } from "react"
import { Plus, Globe, X } from "lucide-react"
import { request } from "@/lib/client"
import { normalizeUrl } from "@/lib/monitors"

export default function AddMonitor({ onCreated }: { onCreated: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const url = normalizeUrl(String(new FormData(form).get("url")))
    if (!url) {
      setError("Use a full HTTP or HTTPS address without credentials.")
      return
    }
    setBusy(true)
    setError("")
    try {
      await request("monitors", { url })
      form.reset()
      dialog.current?.close()
      onCreated()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button
        className="primary"
        onClick={() => {
          setError("")
          dialog.current?.showModal()
        }}
      >
        <Plus />
        Add monitor
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="add-title"
        onCancel={(e) => {
          if (busy) e.preventDefault()
        }}
      >
        <form onSubmit={create}>
          <div className="bar">
            <h2 id="add-title">Add monitor</h2>
            <button
              className="icon"
              type="button"
              disabled={busy}
              aria-label="Close"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <p>Checks run every three minutes.</p>
          <label htmlFor="url">Website URL</label>
          <div className="field">
            <Globe />
            <input
              required
              id="url"
              name="url"
              type="url"
              maxLength={2048}
              placeholder="https://example.com"
            />
          </div>
          {error && <p role="alert">{error}</p>}
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => dialog.current?.close()}
              disabled={busy}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Adding…" : "Add monitor"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
