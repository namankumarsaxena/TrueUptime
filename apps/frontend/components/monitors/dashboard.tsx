"use client"
import { useState } from "react"
import Link from "next/link"
import {
  Activity,
  ArrowDownCircle,
  ArrowUpCircle,
  ChevronRight,
  Clock3,
  Globe,
  Search,
  Radio,
  SlidersHorizontal,
} from "lucide-react"
import { useResource } from "@/hooks/use-resource"
import { age, stateOf, type Monitor } from "@/lib/monitors"
import { Badge, Feedback, Refresh } from "@/components/shared/status"
import AddMonitor from "./add-monitor"

export default function Dashboard() {
  const { data, now, loading, error, refresh } =
    useResource<Monitor[]>("monitors")
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState("All")
  const [created, setCreated] = useState(false)
  const sites = data ?? []
  const rows = sites.filter(
    (s) =>
      (filter === "All" || stateOf(s, now) === filter) &&
      s.url.toLowerCase().includes(query.trim().toLowerCase())
  )
  const up = sites.filter((s) => stateOf(s, now) === "Up").length
  const down = sites.filter((s) => stateOf(s, now) === "Down").length
  function clear() {
    setFilter("All")
    setQuery("")
    setCreated(false)
  }
  return (
    <>
      <div className="bar heading">
        <div>
          <h1>Monitors</h1>
          <p>Website availability and response times</p>
        </div>
        <div className="actions">
          <Refresh loading={loading} refresh={refresh} />
          <AddMonitor
            onCreated={() => {
              clear()
              setCreated(true)
              refresh()
            }}
          />
        </div>
      </div>
      {created && (
        <div className="notice bar" role="status">
          Monitor added. The first check may take a few minutes.
          <button onClick={() => setCreated(false)}>Dismiss</button>
        </div>
      )}
      <Feedback {...{ error, loading, refresh }} hasData={!!data} />
      {data && (
        <>
          <div className="stats">
            {[
              {
                title: "Total monitors",
                value: sites.length,
                Icon: Activity,
                tone: "violet",
              },
              { title: "Up", value: up, Icon: ArrowUpCircle, tone: "green" },
              {
                title: "Down",
                value: down,
                Icon: ArrowDownCircle,
                tone: "red",
              },
              {
                title: "Awaiting data",
                value: sites.length - up - down,
                Icon: Clock3,
                tone: "amber",
              },
            ].map(({ title, value, Icon, tone }) => (
              <div key={title} className="panel stat">
                <span className={"tile " + tone}>
                  <Icon size={22} />
                </span>
                <div>
                  <p>{title}</p>
                  <strong>{value}</strong>
                </div>
              </div>
            ))}
          </div>
          <section className="panel">
            {sites.length > 0 ? (
              <>
                <div className="bar tools">
                  <div className="field">
                    <Search />
                    <input
                      type="search"
                      placeholder="Search websites"
                      aria-label="Search websites"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                  <div className="picker">
                    <SlidersHorizontal size={16} />
                    <select
                      aria-label="Filter by status"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      {["All", "Up", "Down", "Pending", "Stale", "Unknown"].map(
                        (item) => (
                          <option key={item} value={item}>
                            {item === "All" ? "All statuses" : item}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>
                {rows.length ? (
                  <>
                    <div className="gridrow captions">
                      <span>Website</span>
                      <span>Status</span>
                      <span>Response time</span>
                      <span>Last check</span>
                    </div>
                    {rows.map((site) => {
                      const tick = site.ticks[0]
                      return (
                        <Link
                          prefetch={false}
                          key={site.id}
                          className="gridrow site"
                          href={"/monitors/" + site.id}
                        >
                          <div className="address">
                            <Globe size={19} />
                            <span title={site.url}>{site.url}</span>
                          </div>
                          <Badge state={stateOf(site, now)} />
                          <span className="latency">
                            {tick ? tick.response_time_ms + " ms" : "—"}
                          </span>
                          <span className="when">
                            {tick ? age(tick.createdAt, now) : "No checks yet"}
                          </span>
                          <ChevronRight size={16} />
                        </Link>
                      )
                    })}
                  </>
                ) : (
                  <div className="empty">
                    <h2>No matching monitors</h2>
                    <button className="link" onClick={clear}>
                      Clear filters
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="empty">
                <span className="tile violet">
                  <Radio size={27} />
                </span>
                <h2>Monitor your first website</h2>
                <p>
                  Use Add monitor to start checking a website every three
                  minutes.
                </p>
              </div>
            )}
          </section>
          <footer>
            Refreshes every 30 seconds · Checks scheduled every 3 minutes ·
            Stale after 7 minutes
          </footer>
        </>
      )}
    </>
  )
}
