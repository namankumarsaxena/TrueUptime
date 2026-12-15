import { test } from "node:test"
import assert from "node:assert/strict"
import { stateOf, normalizeUrl, isMonitor, age } from "../lib/monitors.ts"

const now = Date.parse("2026-12-15T12:00:00Z")
const tick = {
  id: "1",
  createdAt: new Date(now).toISOString(),
  region_id: "test",
  status: "Down",
  response_time_ms: 10000,
}
const site = { id: "a", url: "https://example.org", ticks: [tick] }

test("only HTTP(S) monitor addresses without embedded credentials are accepted", () => {
  for (const value of [
    "invalid",
    "ftp://example.com",
    "https://user:password@example.com",
    "javascript:alert(1)",
  ])
    assert.equal(normalizeUrl(value), null)
  assert.equal(
    normalizeUrl(" https://EXAMPLE.com/a?q=b#top "),
    "https://example.com/a?q=b"
  )
})
test("the latest tick determines status until it becomes stale", () => {
  assert.equal(stateOf({ ...site, ticks: [] }, now), "Pending")
  assert.equal(stateOf(site, now), "Down")
  assert.equal(stateOf(site, now + 420001), "Stale")
  assert.equal(
    stateOf({ ...site, ticks: [{ ...tick, status: "Unknown" }] }, now),
    "Unknown"
  )
  assert.equal(age(tick.createdAt, now + 180000), "3m ago")
})
test("malformed check data is rejected", () => {
  assert.ok(isMonitor(site))
  assert.ok(!isMonitor({ ...site, ticks: [null] }))
  assert.ok(!isMonitor({ ...site, ticks: [{ ...tick, createdAt: "invalid" }] }))
})
