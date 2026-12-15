# TrueUptime frontend

This Next.js App Router workspace uses the Express routes in apps/api. It needs a running Next.js server. No database credentials or signing keys belong in the frontend.

## Install in the existing monorepo

Back up your current apps/frontend folder outside the repository, including local environment files. Place this archive's apps/frontend at the same path. Keep the root package.json, bun.lock, apps/api and packages unchanged. Node 24 and Bun 1.3.12 match the repository. From the monorepo root run

```sh
bun install
(cd packages/db && bunx prisma generate --config prisma7.config.ts)
```

The API expects a migrated PostgreSQL database with a unique username and passwordHashed field. Use the existing migration history. The secure_users migration defaults old accounts to false. Convert legacy credentials or reset those passwords before expecting those accounts to sign in. Set DATABASE_URL in packages/db and apps/api, and JWT_SECRET in apps/api. Keep secrets out of Git.

In separate terminals at the repository root run

```sh
(cd apps/api && bun run index.ts)
(cd apps/frontend && bun run dev)
```

Open http://localhost:3000. Create an account, sign in and select Add monitor. If the API runs elsewhere, copy .env.example to .env.local in apps/frontend, change API_BASE_URL to the Express server's network address and restart Next. Default is http://127.0.0.1:3001. In containers use a reachable service address.

The API can create monitors without Redis. For live results, start Redis, the pusher and a worker using the same database. The worker's REGION_ID must match an existing Region.id and Redis consumer group on betteruptime:website. Give each worker a unique WORKER_ID in the group. Refreshing the page reads saved results and does not trigger a check.

## Organization

| Location | Responsibility |
| --- | --- |
| app/page.tsx | Entry page and existing-session redirect |
| app/monitors | Shared authenticated layout, dashboard and individual monitor pages |
| app/api | Same-origin handlers for authentication and monitors |
| lib/server/api.ts | Express requests, cookie policy, origin checks and error mapping |
| lib/client.ts | Browser requests, cancellation and expired-session redirects |
| lib/monitors.ts | API data types, validation, URL normalization and status rules |
| components/auth | Signup, signin and signout |
| components/monitors | Dashboard, add dialog, chart and recent checks |
| components/shared | Brand, check status and loading or error displays |
| hooks/use-resource.ts | Refresh on visibility change and every 30 seconds while visible |
| styles | Authentication and monitoring layouts |
| tests | Unit tests for the monitor data model |

## API contract

| Browser request | Express request | Meaning |
| --- | --- | --- |
| POST /api/session with action signup | POST /user/signup | Create account, then prompt for signin |
| POST /api/session with action signin | POST /user/signin | Store the returned JWT in an HTTP-only cookie |
| POST /api/session with action logout | None | Remove the browser session cookie |
| GET /api/monitors | GET /websites | Latest check per site |
| POST /api/monitors | POST /website | Create a monitor with a URL |
| GET /api/monitors/:id | GET /status/:id | Up to ten checks across all regions |

The server sends the raw JWT in Authorization to match the existing middleware. The browser does not receive the token in JSON. Pending means no checks yet. Stale means the latest check is over seven minutes old at the last successful refresh. Awaiting data includes Pending, Stale and Unknown. The chart uses chronological order and the list uses newest first. Regions are shown by ID because that is what the API returns.

## Verification

Run inside apps/frontend

```sh
bun run typecheck
bun run lint
node --test tests/*.test.mjs
bun run build
bun run start
```

Use a test account to verify wrong-password handling, monitor creation, search, status filtering and history. Sign out and revisit /monitors to confirm the redirect. Stop the API and use Refresh to verify the retry state.

## Before public deployment

- Serve Next.js over HTTPS. Set FRONTEND_ORIGIN to the exact public origin without a trailing slash when using a reverse proxy. Keep Express on a private network. Production cookies use Secure, HttpOnly and SameSite=Lax and last 12 hours.
- Signing out removes the cookie. The current API issues tokens without expiry. Add token expiration and revocation to Express, enforce password rules there and rate-limit authentication.
- The existing worker fetches user-submitted URLs. Enforce public-destination and redirect restrictions in the backend and restrict worker network access before allowing untrusted users. Browser validation alone cannot protect the worker.
- Monitor edits, deletion, incident reports and alert delivery require additional backend endpoints. The UI only shows operations the current API supports.

Geist is self-hosted under the included SIL Open Font License. Preview images in the archive use temporary test data.
