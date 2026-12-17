# TrueUptime

A distributed website uptime monitor. Users add URLs, a scheduler fans checks out through **Redis Streams**, region-specific workers probe each site, and results are stored in **PostgreSQL** and shown on a live dashboard.

Built as a TypeScript monorepo (Turborepo + Bun) to explore how real monitoring systems are structured: scheduling, queues, at-least-once delivery, and multi-region probing.

---

## Table of contents

- [Features](#features)
- [Architecture](#architecture)
- [How a check works](#how-a-check-works)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Design decisions](#design-decisions)
- [Security](#security)
- [Testing](#testing)
- [Roadmap](#roadmap)

---

## Features

**Working today**

- Sign up and sign in with argon2id-hashed passwords and JWT auth
- Add websites to monitor; each user only sees their own monitors
- Scheduler (`pusher`) enqueues every monitored URL every 3 minutes
- Redis Streams with **consumer groups**: one group per region, so every region checks every site, and workers inside a region share the load
- Workers measure response time, record `Up` / `Down`, and acknowledge a message only after the result is saved (at-least-once delivery)
- Dashboard with live state per monitor: `Up`, `Down`, `Pending`, `Unknown`, or `Stale` (no recent check arrived)
- Monitor detail page with a response-time chart of the latest checks
- Frontend acts as a backend-for-frontend: the JWT lives in an `httpOnly` cookie and is never exposed to browser JavaScript

**Planned** (see the [roadmap](#roadmap)): failure confirmation, incidents, alerts, uptime percentages, Docker Compose, CI.

---

## Architecture

```mermaid
flowchart LR
    User["User (browser)"] --> FE["Next.js frontend<br/>route handlers act as BFF"]
    FE -->|"JWT from httpOnly cookie"| API["Express API<br/>:3001"]
    API <-->|"Prisma"| PG[("PostgreSQL")]

    PUSH["Pusher<br/>runs every 3 min"] -->|"read all websites"| PG
    PUSH -->|"XADD"| STREAM[["Redis Stream<br/>betteruptime:website"]]

    STREAM -->|"XREADGROUP<br/>group = region A"| WA1["Worker A1"]
    STREAM -->|"XREADGROUP<br/>group = region A"| WA2["Worker A2"]
    STREAM -->|"XREADGROUP<br/>group = region B"| WB1["Worker B1"]

    WA1 & WA2 & WB1 -->|"HTTP GET"| SITES["Monitored websites"]
    WA1 & WA2 & WB1 -->|"insert WebsiteTick<br/>then XACK"| PG
```

| Service | Responsibility |
| --- | --- |
| `apps/frontend` | Next.js UI. Route handlers proxy to the API and manage the session cookie |
| `apps/api` | Express REST API: auth, monitor creation, monitor status |
| `apps/pusher` | Scheduler. Every 3 minutes, publishes every monitored URL to the stream |
| `apps/worker` | Consumer. Reads from the stream, probes the URL, stores the result, acknowledges |
| `packages/db` | Prisma schema, migrations, and shared database client |
| `packages/redis` | Shared Redis Streams helpers (`xAddBulk`, `xReadGroup`, `xAckBulk`) |

---

## How a check works

```mermaid
sequenceDiagram
    participant P as Pusher
    participant R as Redis Stream
    participant W as Worker (region X)
    participant S as Target site
    participant D as PostgreSQL
    participant U as Dashboard

    P->>D: fetch all websites
    P->>R: XADD url + id for each site
    W->>R: XREADGROUP (group = region X, up to 5 messages)
    R-->>W: batch of pending checks
    W->>S: GET url (10 s timeout)
    S-->>W: response or error
    W->>D: insert WebsiteTick (status, response_time_ms, region)
    W->>R: XACK message ids that were saved
    U->>D: read latest ticks via API
```

If a worker crashes or the database write fails, the message is **not** acknowledged and stays in the stream's pending list instead of being silently lost.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Monorepo | Turborepo, Bun workspaces |
| Language | TypeScript |
| Frontend | Next.js (App Router), React, Tailwind CSS, shadcn/ui |
| API | Express, Zod validation, JSON Web Tokens |
| Queue | Redis Streams (consumer groups) |
| Database | PostgreSQL, Prisma ORM |
| Auth | argon2id password hashing (`Bun.password`) |

---

## Repository layout

```
.
├── apps
│   ├── api/          # Express REST API
│   ├── frontend/     # Next.js dashboard (UI + BFF route handlers)
│   ├── pusher/       # Scheduler: enqueues checks
│   └── worker/       # Probe worker: runs checks, stores results
└── packages
    ├── db/           # Prisma schema, migrations, client
    ├── redis/        # Redis Streams helpers (imported as `redisstream`)
    ├── eslint-config/
    └── typescript-config/
```

---

## Getting started

### Prerequisites

- [Bun](https://bun.sh) 1.3+
- Node.js 24+
- PostgreSQL running locally
- Redis running locally on the default port (`6379`)

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment

Create `.env` files as described in [Environment variables](#environment-variables).

### 3. Set up the database

```bash
cd packages/db
bunx prisma generate --config prisma7.config.ts
bunx prisma migrate deploy --config prisma7.config.ts
```

Create at least one region. The region `id` is also the worker's consumer group name:

```sql
INSERT INTO "Region" (id, name) VALUES ('india', 'India');
```

### 4. Create the consumer group (once per region)

```bash
redis-cli XGROUP CREATE betteruptime:website india 0 MKSTREAM
```

> Both this step and the region insert are manual for now. Automating them is on the [roadmap](#roadmap).

### 5. Start the services

Run each in its own terminal:

```bash
# API  ->  http://localhost:3001
cd apps/api && bun run index.ts

# Scheduler
cd apps/pusher && bun run index.ts

# Worker (use the same id as the Region row and consumer group)
cd apps/worker && REGION_ID=india WORKER_ID=worker-1 bun run index.ts

# Frontend  ->  http://localhost:3000
cd apps/frontend && bun run dev
```

To add capacity, start more workers with the same `REGION_ID` and different `WORKER_ID` values. To add a region, create a new `Region` row and consumer group, then start workers with that `REGION_ID`.

---

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `DATABASE_URL` | api, pusher, worker, db | PostgreSQL connection string |
| `JWT_SECRET` | api | Secret used to sign and verify JWTs |
| `REGION_ID` | worker | Region id; must match a `Region` row and a Redis consumer group |
| `WORKER_ID` | worker | Unique consumer name within the region |
| `API_BASE_URL` | frontend | Server-side URL of the Express API, no `/api` suffix (default `http://127.0.0.1:3001`) |
| `FRONTEND_ORIGIN` | frontend | Exact public origin when deployed behind a proxy, no trailing slash |

---

## API reference

All routes except signup and signin require the JWT in the `Authorization` header.

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/user/signup` | No | Create an account `{ username, password }` |
| `POST` | `/user/signin` | No | Returns `{ jwt }` |
| `POST` | `/website` | Yes | Add a monitor `{ url }`, returns `{ id }` |
| `GET` | `/websites` | Yes | List your monitors with their latest check |
| `GET` | `/status/:websiteId` | Yes | A monitor with its 10 most recent checks |

The Next.js frontend exposes its own same-origin routes (`/api/session`, `/api/monitors`) which call the API on the server side.

---

## Data model

```mermaid
erDiagram
    User ||--o{ Website : owns
    Website ||--o{ WebsiteTick : "has checks"
    Region ||--o{ WebsiteTick : "ran in"

    User {
        string id PK
        string username UK
        string password
    }
    Website {
        string id PK
        string url
        datetime timeAdded
        string userId FK
    }
    Region {
        string id PK
        string name
    }
    WebsiteTick {
        string id PK
        int response_time_ms
        enum status "Up, Down, Unknown"
        string website_id FK
        string region_id FK
        datetime createdAt
    }
```

---

## Design decisions

**Why Redis Streams instead of `setInterval` in one process?**
A single in-process timer stops working the moment you want more than one machine, survives no restarts, and cannot retry. Streams give a durable log, and consumer groups give load-sharing and per-message acknowledgement.

**Why one consumer group per region?**
A consumer group receives every message in the stream, while consumers inside one group split the messages between them. So giving each region its own group means *every region checks every site*, and adding workers to a region scales throughput for that region.

**Why acknowledge only after the database write?**
This gives at-least-once delivery. A crash between probing and saving leaves the message pending instead of losing the check. The trade-off is that a check can occasionally be processed twice, which is acceptable for time-series monitoring data.

**Why a backend-for-frontend in Next.js?**
The browser never sees the JWT. Route handlers read it from an `httpOnly` cookie and forward it to the API, which removes the main way an XSS bug could steal a session.

**Why a `Stale` state?**
A monitor whose last check is older than about 7 minutes (two missed 3-minute cycles plus a minute of slack) is shown as `Stale` rather than trusting an old `Up`. A dead worker should not look like a healthy site.

---

## Security

- Passwords hashed with **argon2id**
- Session JWT stored in an **`httpOnly`**, `sameSite=lax` cookie (`secure` in production)
- Frontend route handlers check `Content-Type`, `Origin`, `Sec-Fetch-Site`, and request size before calling the API
- Monitor URLs are normalized in the UI: only `http`/`https`, no embedded credentials, length-limited
- Ownership enforced in queries: a user can only read their own monitors

Known gaps are tracked in the roadmap below, including server-side URL validation to block requests to private or internal addresses.

---

## Testing

```bash
# Frontend unit tests (URL normalization, monitor state logic, data validation)
cd apps/frontend && node --test tests/monitors.test.mjs

# API tests (require the API and database to be running)
cd apps/api/tests && bun test
```

---

## Roadmap

**Reliability**
- [ ] Create regions and consumer groups automatically on startup
- [ ] Use blocking reads (`XREADGROUP ... BLOCK`) to stop the worker polling loop
- [ ] Reclaim stuck messages with `XAUTOCLAIM`
- [ ] Trim the stream so it doesn't grow forever

**Monitoring features**
- [ ] Confirm downtime after N consecutive failures before marking a site down
- [ ] Incident tracking with start time, end time, and duration
- [ ] Alerts on state changes (email, Discord, or Telegram webhook)
- [ ] Uptime percentage and response-time charts for 24h, 7d, and 30d
- [ ] Public status pages

**Security and quality**
- [ ] Server-side URL validation that blocks private and loopback address ranges
- [ ] JWT expiry and rate limiting on sign-in
- [ ] Index on `WebsiteTick(website_id, createdAt)` and a data retention job
- [ ] Rewrite API tests with real assertions against a test database

**DevOps**
- [ ] Docker Compose for the full stack
- [ ] GitHub Actions: lint, type-check, test
- [ ] Live deployment

---

## License

MIT