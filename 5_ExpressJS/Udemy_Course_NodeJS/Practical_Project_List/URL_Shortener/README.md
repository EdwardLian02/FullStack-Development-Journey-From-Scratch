# cut.

**Turn a long link into a short one, then find out who clicked it.**

A URL shortener with analytics, built with Node.js, Express and EJS. Paste an address, get something like `yourapp.com/aB3x9`, and open its stats page to see clicks per day and where visitors came from.

> **Status: work in progress (core loop works).** You can shorten a URL, follow the short link (a click is recorded), and open the stats page with real data. Still to come: input validation, custom aliases, delete, rate limiting. See [Where the project is today](#where-the-project-is-today).

---

## The story

Picture a newsletter author about to send this link to four thousand people:

```
https://www.example-news-site.com/2026/11/28/science/the-surprisingly-long-story-of-how-a-very-long-address-got-short?utm_source=newsletter&utm_medium=email&utm_campaign=weekly
```

It is 176 characters long. It wraps badly in chat apps, it looks suspicious in a text message, and nobody wants to type it from a printed page. Worse, once it is sent, the author is blind. Did anyone click? On which day? Did the link in the tweet beat the one in the email?

So they cut it down to `https://yourapp.com/aB3x9`, 25 characters. And now the link reports back. Every visit is counted, and the author can open `/stats/aB3x9` to see a bar for each day and a table of where the clicks came from.

That is the whole product. It does two jobs and does them plainly: **make long links short**, and **tell you what happened to them**.

## The problem it solves

| The pain | How cut. answers it |
|---|---|
| Long URLs break, wrap and look untrustworthy | One short, unguessable code per link, or an alias you choose |
| You share a link and never learn how it did | A click is recorded on every visit, then shown per day and per referrer |
| Links that should not live forever do | Optional expiry date; after it, visitors see a clear "expired" page |
| Link tools get abused | URL validation, a rate limit on link creation, and a refusal to link back to the app itself |

## Why this project exists

This is also a learning project. It is small enough to finish in a few weekends, but it covers the parts of Node and Express that a basic CRUD app never touches:

- the **redirect hot path**, where speed matters and a slow database write must never delay the visitor
- a **unique index** and why a lookup by `code` needs one
- **HTTP caching semantics**: why a 301 would quietly ruin the click counts
- **middleware** written from scratch, in the form of a rate limiter
- a **time-series query** (`GROUP BY DATE(...)`) that becomes a chart
- a first **deployment** with a hosted database

The full reasoning, requirements and acceptance criteria are in [PRD.md](PRD.md).

## What it does

| Feature | Status |
|---|---|
| Home page with the shorten form, URL counter, custom alias and expiry presets | Done (UI); alias is not saved yet |
| Result block with copy button | Done |
| Database: MySQL with Sequelize, `Link` and `Click` models | Done |
| Creating links with a random base62 code (retry on collision) and optional expiry | Done |
| `GET /:code` redirect (302), click counter and click log | Done |
| Stats page with real data: total clicks, clicks per day (last 30 days), top 5 referrers | Done |
| Dedicated pages for unknown routes (404), unknown links (404), expired links (410) | Done |
| URL validation (`http`/`https` only, max 2048 characters, never the app's own host) | Planned |
| Custom alias (3-32 characters) and the 409 "alias taken" error | Planned |
| Delete a link (`POST /links/:code/delete`) | UI done, route planned |
| Rate limiting and abuse protection (429 page) | UI done, logic planned |
| Accounts, so only the owner sees their links | Optional, last |

## The life of a link

1. **Creation.** The creator pastes a URL and optionally adds an expiry (and, once built, an alias). The server picks a random 7-character base62 code, retrying on a collision, and saves it. *Validation (only `http` and `https`, at most 2048 characters, never the app's own host) is planned but not written yet.*
2. **A visit.** Someone opens `/aB3x9`. The server looks up the code and checks the expiry. Then, in one database transaction, it adds 1 to the link's `clickCount` and inserts a click row (time, referrer host, user agent). Finally it answers with a **302 redirect**. If the tracking write fails, the error is logged and the visitor is still redirected.
3. **The aftermath.** The creator opens `/stats/aB3x9` and sees the total, one bar per day for the last 30 days, and the referrers ranked by clicks.
4. **The edge cases.** An unknown code gets a 404 page. An expired one gets a 410 page and logs no click.

## Decisions worth knowing about

- **302, not 301.** Browsers cache a 301 and skip the server on repeat visits, so those clicks would never be counted. A 302 keeps every click reaching the server.
- **A failed click write never breaks the redirect.** Tracking is wrapped in its own `try/catch`; the error is logged and the visitor still lands on the destination. *Today the redirect still waits for the transaction to finish. The original goal, responding first and logging after, is a possible next step.*
- **Counter and log change together.** `clickCount` and the click row are written in one Sequelize transaction, so the total on the link can never drift from the rows behind the chart.
- **Random codes, not sequential ones.** `aB3x9` cannot be guessed from `aB3x8`, and the retry loop on collisions is a useful thing to have written once.
- **Case-sensitive codes.** The `links` table uses the `utf8mb4_bin` collation, so `aB3x9` and `ab3x9` are different links.
- **Referrers are stored as a host only** (`news.ycombinator.com`, not the full URL). A missing or unparseable header is stored as `NULL` and shown as "Direct or unknown".
- **A hand-written rate limiter** (an in-memory fixed window of about 20 lines) before reaching for a library, so the middleware is understood and not just installed. *Planned.*
- **No raw IP addresses are stored.** If an IP signal is ever needed, it will be a salted hash.

## Tech stack

| Layer | Choice |
|---|---|
| Runtime and server | Node.js, Express 5 |
| Views | EJS, server-rendered, no front-end framework |
| Database | MySQL (`mysql2` driver) with Sequelize 6; tables are created by `sequelize.sync()` on startup |
| Chart | Chart.js 4, loaded from a CDN on the stats page |
| Fonts | Archivo and Martian Mono from Google Fonts |
| Dev tooling | nodemon |

## Where the project is today

**Done**
- All pages, their styles and their scripts (`views/`, `public/`)
- MySQL connection and the `Link` / `Click` models with their relation (`Link.hasMany(Click)`, cascade on delete)
- `POST /shorten`: random unique code with collision retry, optional expiry (converted from the browser's time zone)
- `GET /:code`: lookup, 404 for unknown, 410 for expired, transactional click tracking, 302 redirect
- `GET /stats/:code`: real totals, a per-day `GROUP BY DATE(clickedAt)` query for the chart, top 5 referrers

**Next**
1. URL validation on `POST /shorten`: `http`/`https` only, 2048 characters at most, reject the app's own host (400)
2. Custom alias with the 409 "alias taken" error
3. `POST /links/:code/delete` (the stats page already has the button and the confirmation)
4. Rate limiting middleware (429 with `Retry-After`)
5. Remove the dummy data blocks from the views now that controllers pass real data

**Known rough edges**
- `util/generate_code.js` rethrows the wrong thing on a non-collision error (`!error instanceof ...` and `err` is undefined), so unexpected database errors are swallowed and retried.
- `controllers/error_controller.js` renders a `500` view that does not exist yet; `views/error.ejs` already supports status 500.
- The redirect waits for the click transaction (see [Decisions](#decisions-worth-knowing-about)).
- The database credentials are hardcoded in `util/database.js`.

## Getting started

**Requirements:** Node.js and a running MySQL server.

1. Create the database (the tables are created automatically on first start):

   ```sql
   CREATE DATABASE url_shortener_db CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
   ```

2. The connection settings are in [util/database.js](util/database.js): database `url_shortener_db`, user `root`, host `localhost`. Change the password there to match your MySQL setup.

3. Install and run:

   ```bash
   npm install
   npm start          # runs nodemon app.js
   ```

The server only starts if it can connect to and sync with the database. Then open <http://localhost:3000>. Pages you can visit:

| URL | Shows |
|---|---|
| `/` | The shorten form |
| `/stats/:code` | The stats page for a real link |
| `/:code` | Redirects to the destination (302), or an error page for an unknown (404) or expired (410) link |
| `/error` | The error page |
| anything else | The 404 page |

**Previewing other states.** The views still fall back to dummy data when a controller passes nothing, and a `dummy` value switches states. For example, in a controller:

```js
res.render('home',  { dummy: 'result' });        // success block, or 'error' / 'alias-taken'
res.render('stats', { dummy: 'empty' });         // "no clicks yet", or 'expired'
res.render('error', { status: 429 });            // rate-limit page with a countdown
```

The dummy blocks sit between `DUMMY DATA (starts)` and `(ends)` comments in [views/home.ejs](views/home.ejs) and [views/stats.ejs](views/stats.ejs). They are scheduled for removal.

## Project structure

```
URL_Shortener/
├── app.js                  # Express setup, middleware order, model relation, db sync, listen
├── routes/
│   └── rhome.js            # /, /shorten, /error, /stats/:code, /:code
├── controllers/
│   ├── home_controller.js  # home, shorten, stats, redirect + click tracking
│   ├── 404_controller.js   # catch-all for unknown routes
│   └── error_controller.js # error-handling middleware
├── models/
│   ├── link.js             # code (unique), targetUrl, clickCount, expiresAt
│   └── click.js            # linkId, clickedAt, referrer, userAgent
├── util/
│   ├── database.js         # Sequelize connection to MySQL
│   └── generate_code.js    # random base62 code, create-with-retry
├── views/
│   ├── home.ejs            # form, result block, form errors
│   ├── stats.ejs           # totals, chart, referrers, delete
│   ├── error.ejs           # 404 / 410 / 429 / 400 / 500 for links and requests
│   ├── 404.ejs             # unknown route
│   └── partials/           # head, header, footer, time
├── public/
│   ├── css/main.css
│   └── js/                 # app.js (shared), home.js, stats.js
└── PRD.md                  # requirements, data model, decisions
```

## Routes

Fixed routes must be registered before the catch-all `GET /:code`, or it swallows them (see [routes/rhome.js](routes/rhome.js)).

| Method and path | Behavior | Status codes | Status |
|---|---|---|---|
| `GET /` | Home page with the form | 200 | Done |
| `POST /shorten` | Create the link, show the result | 201, 400 (bad expiry) | Done; validation, 409 and 429 planned |
| `GET /stats/:code` | Analytics page | 200, 404 | Done |
| `GET /:code` | Look up, check expiry, log the click, redirect | 302, 404, 410 | Done |
| `POST /links/:code/delete` | Delete a link and its clicks | 302, 404 | Planned |

## Data model

- **links**: `id`, `code` (`VARCHAR(32)`, unique index, case-sensitive), `targetUrl` (`VARCHAR(2048)`), `clickCount`, `expiresAt` (nullable), `createdAt`, `updatedAt`
- **clicks**: `id` (`BIGINT`), `linkId` (index on `linkId, clickedAt`), `clickedAt`, `referrer` (host only, nullable), `userAgent` (nullable). No `createdAt`/`updatedAt`; `clickedAt` is the timestamp.

A `Link` has many `Click`s, and deleting a link cascades to its clicks. See [PRD.md](PRD.md#5-data-model-sequelize-mysql) for the original design notes.

## Design notes

The interface is deliberately plain, with one loud moment. When a link is created, the long address is eaten away from the right and the short code is marked with a highlighter. It plays once, and it is skipped when the visitor prefers reduced motion. Everywhere else the page stays quiet: left-aligned type, a fog-grey background, navy ink, and cobalt for actions. Archivo (condensed for headlines) carries the voice, and Martian Mono appears only where the content really is code, which means URLs and short codes.

The pages work at phone width, keep visible keyboard focus, and the delete button works even with JavaScript off.

## Roadmap

| Milestone | Scope |
|---|---|
| M1 | Shorten a URL, redirect, count clicks, validate input (all but validation done) |
| M2 | Click log, stats page and chart, custom alias, expiring links (all but the alias done) |
| M3 | Rate limiting, abuse protection, public deployment |
| M4 (optional) | Accounts and per-user dashboards |

Each milestone ends in a working, committed state, so the project can stop after any of them.

## Open questions

- Should stats pages stay public to anyone who knows the code, or be private to the creator? Until accounts exist, anyone with `/stats/:code` can see them. The home page says so plainly.
- Which hosting provider, given that MySQL hosting is often paid?

## License

ISC. Built by YeXing_ as part of a full-stack learning journey.
