"use client"
import Link from "next/link"
import { ArrowLeft, Clock3 } from "lucide-react"
import { useResource } from "@/hooks/use-resource"
import { stateOf, type Monitor } from "@/lib/monitors"
import { Badge, Feedback, Refresh } from "@/components/shared/status"

export default function Details({ id }: { id: string }) {
  const { data, now, error, loading, refresh } = useResource<Monitor>(
    "monitors/" + encodeURIComponent(id)
  )
  const ticks = data?.ticks ?? []
  const max = Math.max(1, ...ticks.map((t) => t.response_time_ms))
  const latest = ticks[0]
  return (
    <>
      <div className="bar">
        <Link href="/monitors" className="back">
          <ArrowLeft />
          All monitors
        </Link>
        <Refresh {...{ loading, refresh }} />
      </div>
      <Feedback {...{ error, loading, refresh }} hasData={!!data} />
      {data && (
        <>
          <div className="title">
            <h1>{data.url}</h1>
            <Badge state={stateOf(data, now)} />
          </div>
          {latest ? (
            <>
              <section className="panel plot">
                <div className="bar">
                  <h2>Response time</h2>
                  <strong>
                    {latest.response_time_ms} ms <small>latest</small>
                  </strong>
                </div>
                <p>
                  Last {ticks.length} {ticks.length === 1 ? "check" : "checks"}{" "}
                  across all regions
                </p>
                <div className="bars" aria-hidden="true">
                  {ticks
                    .slice()
                    .reverse()
                    .map((t) => (
                      <div
                        key={t.id}
                        title={
                          new Date(t.createdAt).toLocaleString() +
                          " · " +
                          t.status +
                          " · " +
                          t.response_time_ms +
                          " ms"
                        }
                      >
                        <span>{t.response_time_ms}</span>
                        <i
                          className={t.status}
                          style={{
                            height: Math.max(
                              2,
                              (120 * t.response_time_ms) / max
                            ),
                          }}
                        />
                      </div>
                    ))}
                </div>
                <div className="bar axis">
                  <span>Oldest</span>
                  <span>Latest</span>
                </div>
              </section>
              <section className="panel history">
                <h2>Recent checks</h2>
                <div className="scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Time (local)</th>
                        <th>Status</th>
                        <th>Response time</th>
                        <th>Region ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ticks.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <time dateTime={t.createdAt}>
                              {new Date(t.createdAt).toLocaleString()}
                            </time>
                          </td>
                          <td>
                            <Badge state={t.status} />
                          </td>
                          <td>{t.response_time_ms} ms</td>
                          <td>{t.region_id}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <div className="panel empty">
              <span className="tile awaiting">
                <Clock3 />
              </span>
              <h2>Waiting for the first check</h2>
              <p>
                Checks run every three minutes. This page refreshes
                automatically.
              </p>
            </div>
          )}
        </>
      )}
    </>
  )
}
