# URL Shortener with Analytics: PRD

Date: 2026-11-28 · Status: Draft, awaiting approval · Owner: builder (solo)

## 1. Overview

A web app that turns long URLs into short links (`yourapp.com/aB3x9`), redirects visitors to the original URL, and records each click so the link's owner can see how it performs (clicks per day, top referrers).

**Why build it:** it is a small-scope project with real backend depth. It exercises the parts of Node/Express that the Shop project did not: the redirect hot path, database indexing, HTTP caching semantics, middleware (rate limiting, validation), time-series queries, and a first deployment.

## 2. Goals, Non-goals, Anti-goals

### Goals
- Shorten a URL in one step and get a working short link.
- Redirect fast and reliably, with the original URL always reached.
- Show per-link analytics: total clicks, clicks per day, top referrers.
- Support optional custom aliases and expiry dates.
- Protect the service from abuse (URL validation, rate limiting).
- Deploy it publicly with a hosted database.

### Learning goals (the real success measure)
- Explain why `code` needs a unique index, and demonstrate it with `EXPLAIN` on a large seeded table.
- Explain 301 vs 302 and its effect on analytics accuracy.
- Write at least one piece of middleware from scratch (the rate limiter).
- Write a `GROUP BY DATE(...)` query and render it as a chart.

### Non-goals (v1)
- Link editing after creation (create and delete only).
- Teams, billing, API keys, public developer API.
- Geo-location or device-level analytics.
- Custom domains per user.
- High-availability or horizontal scaling.

### Anti-goals (failure even if it "works")
- Click counts that silently undercount (e.g. because of cached 301 redirects).
- Redirect latency that depends on analytics writes.
- Accepting dangerous schemes (`javascript:`, `data:`) or redirect loops to the app's own domain.
- Copy-pasting a rate limiter or validator without understanding it.

## 3. Users and Use Cases

| User | Need |
|---|---|
| **Link creator** | Paste a long URL, get a short one, and later see how many people clicked and from where. |
| **Link visitor** | Click a short link and land on the destination with no visible delay. |
| **Builder (primary stakeholder)** | Learn deep backend concepts; end with a deployable portfolio piece. |

Core flows:
1. Creator submits a URL, optionally an alias and an expiry date, and receives the short link.
2. Visitor opens the short link and is redirected, and the click is recorded.
3. Creator opens `/stats/:code` and views totals, a per-day chart, and top referrers.
4. Visitor opens an expired or unknown link and sees a clear message.

## 4. Functional Requirements

### Tier 1: MVP (about one weekend)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| F1 | Shorten a URL via a form on `/` | Valid `http(s)` URL returns a short link on the page with a copy button |
| F2 | Redirect `GET /:code` | Known code returns a redirect to `targetUrl`; unknown code returns 404 page |
| F3 | Click counter | Each redirect increments the link's visible click total |
| F4 | URL validation | Non-`http(s)` input is rejected with a readable error and HTTP 400 |

### Tier 2: Analytics

| ID | Requirement | Acceptance criteria |
|---|---|---|
| F5 | Click log | Each redirect inserts a `clicks` row (time, referrer, user agent) |
| F6 | Stats page `/stats/:code` | Shows total clicks, a per-day bar chart, and a top-referrers table; empty state when no clicks |
| F7 | Custom alias | Creator may choose a code (3-32 chars, `[A-Za-z0-9_-]`); duplicate alias returns a clear error |
| F8 | Expiring links | Optional `expiresAt`; after that time the link returns a 410 "expired" page and no click is logged |

### Tier 3: Hardening and ship

| ID | Requirement | Acceptance criteria |
|---|---|---|
| F9 | Rate limiting | Creating links is limited per client IP (default 10/min); exceeding returns 429 with `Retry-After` |
| F10 | Abuse protection | Reject target URLs pointing at the app's own host; reject URLs over 2048 chars |
| F11 | Accounts (optional) | Users sign up and log in; only the owner sees and deletes their links and stats |
| F12 | Deployment | App reachable on a public URL backed by a hosted MySQL database |

## 5. Data Model (Sequelize, MySQL)

**links**

| Column | Type | Notes |
|---|---|---|
| id | INT, PK, auto-increment | |
| code | VARCHAR(32), **UNIQUE index** | Lookup key for redirects; case-sensitive collation |
| targetUrl | VARCHAR(2048) | Validated `http(s)` URL |
| clickCount | INT, default 0 | Denormalized total for fast display |
| expiresAt | DATETIME, nullable | |
| userId | INT, nullable, FK | Only if F11 is built |
| createdAt, updatedAt | DATETIME | Set explicitly (see note below) |

**clicks**

| Column | Type | Notes |
|---|---|---|
| id | BIGINT, PK | |
| linkId | INT, FK → links.id | Index on `(linkId, clickedAt)` for the per-day query |
| clickedAt | DATETIME | |
| referrer | VARCHAR(2048), nullable | Stored as host only if the full URL is not needed |
| userAgent | VARCHAR(512), nullable | |

Relation: `Link.hasMany(Click)`, `Click.belongsTo(Link)`.

Note from the Shop project: Sequelize does not create DB-level defaults for timestamps. Let Sequelize manage `createdAt`/`updatedAt` through the model rather than inserting with raw SQL.

## 6. Routes and Behavior

| Method + path | Behavior | Status codes |
|---|---|---|
| `GET /` | Home page with the shorten form | 200 |
| `POST /shorten` | Validate, generate or accept code, save link, show result | 201/200, 400 invalid, 409 alias taken, 429 rate-limited |
| `GET /:code` | Look up code, check expiry, log click, redirect | 302 redirect, 404 unknown, 410 expired |
| `GET /stats/:code` | Render analytics page | 200, 404 |
| `POST /links/:code/delete` | Delete link and its clicks (owner only if F11) | 302, 403, 404 |

Route order matters: `/stats/:code` and other fixed routes must be registered before the catch-all `/:code`.

## 7. Non-Functional Requirements

- **Performance:** redirect responds without waiting for click logging. Target under 50 ms locally for a single lookup.
- **Security:** allow only `http` and `https` schemes; escape all user-supplied strings in EJS (`<%= %>`); parameterized queries via Sequelize only.
- **Privacy:** do not store raw IP addresses. If an IP signal is needed for analytics, store a salted hash.
- **Reliability:** a failed click write must never break the redirect (log the error and continue).
- **Observability:** log each rate-limit rejection and each failed click write to the console.

## 8. Key Design Decisions

| Decision | Options | Recommendation |
|---|---|---|
| Code generation | (a) random 6-7 char base62 with collision retry; (b) base62 of auto-increment ID; (c) hash of URL | **(a)**: not guessable, simple retry loop, teaches collision handling. Revisit (b) as an experiment. |
| Redirect status | 301 (permanent, cached by browsers) vs 302/307 (not cached) | **302**: keeps every click reaching the server so analytics stay accurate. |
| Click logging | Await the insert before redirecting vs fire-and-forget after responding | **Respond first, then log**, with errors caught. Redirect latency stays independent of DB write time. |
| Rate limiter | Hand-written in-memory fixed window vs `express-rate-limit` | **Hand-write first** (about 20 lines, in-memory `Map`) to learn middleware. Swap to the library if deploying multiple instances. |
| Chart | Server-rendered SVG vs Chart.js on the stats page | **Chart.js** loaded from a CDN, fed by data from the `GROUP BY DATE(clickedAt)` query rendered into the EJS page. |

## 9. Milestones and Tech Stack

**Stack (builds on the Shop project):** Node.js, Express 5, EJS, Sequelize 6, MySQL (mysql2), nodemon for dev. New: Chart.js (client), optionally `express-rate-limit`, hosting on Render/Railway/Fly (provider TBD).

| Milestone | Scope | Rough size |
|---|---|---|
| M1 | Tier 1: shorten, redirect, counter, validation | 1 weekend |
| M2 | Tier 2: click log, stats page and chart, alias, expiry | 1 weekend |
| M3 | Tier 3: rate limiting, abuse protection, deploy | 1 weekend |
| M4 (optional) | Accounts and per-user dashboards | 1 weekend |

Each milestone ends in a working, committed state, so the project can stop after any of them.

## 10. Open Questions and Assumptions

Assumptions (my calls, change any of them):
- Stay on MySQL + Sequelize since the setup already exists.
- Server-rendered EJS UI, no front-end framework.
- Anonymous link creation in M1-M3; accounts only in M4.
- Hosted deployment uses a free-tier MySQL or equivalent.

Open questions for the builder:
1. Is this mainly a portfolio piece or something to share with friends? (Decides how much polish and whether to build M4.)
2. Should stats pages be public to anyone with the code, or private to the creator? (Without accounts, anyone who knows `/stats/:code` can see them.)
3. Which hosting provider, given that MySQL hosting is often paid?
