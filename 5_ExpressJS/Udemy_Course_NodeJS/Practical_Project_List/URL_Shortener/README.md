# cut.

**Turn a long link into a short one, then find out who clicked it.**

A URL shortener with analytics, built with Node.js, Express and EJS. Paste an address, get something like `yourapp.com/aB3x9`, and open its stats page to see clicks per day and where visitors came from.

> **Status: work in progress.** The interface is finished and every page renders with dummy data. The backend (database, redirects, click tracking) is the next step. See [Where the project is today](#where-the-project-is-today).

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
| Home page with the shorten form, URL counter, custom alias and expiry presets | UI done |
| Result block with copy button | UI done |
| Stats page: total clicks, clicks-per-day chart, top referrers, empty state, delete with confirmation | UI done |
| Dedicated pages for unknown routes (404), unknown links (404), expired links (410), rate limiting (429) | UI done |
| Creating links, generating codes, validation | Planned |
| `GET /:code` redirect and click logging | Planned |
| Rate limiting and abuse protection | Planned |
| Database (MySQL with Sequelize) | Planned |
| Accounts, so only the owner sees their links | Optional, last |

## The life of a link

1. **Creation.** The creator pastes a URL and optionally adds an alias and an expiry. The server validates it (only `http` and `https`, at most 2048 characters, never the app's own host), picks a random base62 code, retrying on a collision, and saves it.
2. **A visit.** Someone opens `/aB3x9`. The server looks up the code, checks the expiry, answers with a **302 redirect**, and only then records the click: time, referrer and user agent. If that write fails, the redirect has already happened.
3. **The aftermath.** The creator opens `/stats/aB3x9` and sees the total, one bar per day for the last 30 days, and the referrers ranked by clicks.
4. **The edge cases.** An unknown code gets a 404 page. An expired one gets a 410 page and logs no click.

## Decisions worth knowing about

- **302, not 301.** Browsers cache a 301 and skip the server on repeat visits, so those clicks would never be counted. A 302 keeps every click reaching the server.
- **Respond first, log after.** The redirect does not wait for the click insert. Redirect speed stays independent of how fast the database writes.
- **Random codes, not sequential ones.** `aB3x9` cannot be guessed from `aB3x8`, and the retry loop on collisions is a useful thing to have written once.
- **A hand-written rate limiter** (an in-memory fixed window of about 20 lines) before reaching for a library, so the middleware is understood and not just installed.
- **No raw IP addresses are stored.** If an IP signal is ever needed, it will be a salted hash.

## Tech stack

| Layer | Choice |
|---|---|
| Runtime and server | Node.js, Express 5 |
| Views | EJS, server-rendered, no front-end framework |
| Database | MySQL with Sequelize 6 (planned; `sequelize` is installed, the driver and models are not yet) |
| Chart | Chart.js 4, loaded from a CDN on the stats page |
| Fonts | Archivo and Martian Mono from Google Fonts |
| Dev tooling | nodemon |

## Where the project is today

**Done**
- All pages, their styles and their scripts (`views/`, `public/`)
- The routing skeleton: `/`, `/error`, `/stats/:code` and the catch-all 404
- Dummy data inside the views, so you can route to any page before writing logic

**Next**
1. Set up the `Link` and `Click` models and the MySQL connection (`models/` is empty for now)
2. `POST /shorten`: validation, code generation, saving
3. `GET /:code`: lookup, expiry check, redirect, click logging
4. Feed real data into the stats page, then remove the dummy data blocks

## Getting started

```bash
npm install
npm start          # runs nodemon app.js
```

Then open <http://localhost:3000>. Pages you can visit right now:

| URL | Shows |
|---|---|
| `/` | The shorten form |
| `/stats/aB3x9` | A stats page filled with dummy numbers (any code works for now) |
| `/error` | The error page |
| anything else | The 404 page |

**Previewing other states.** The views fall back to dummy data when a controller passes nothing, and a `dummy` value switches states. For example, in a controller:

```js
res.render('home',  { dummy: 'result' });        // success block, or 'error' / 'alias-taken'
res.render('stats', { dummy: 'empty' });         // "no clicks yet", or 'expired'
res.render('error', { status: 429 });            // rate-limit page with a countdown
```

The dummy blocks sit between `DUMMY DATA (starts)` and `(ends)` comments in [views/home.ejs](views/home.ejs) and [views/stats.ejs](views/stats.ejs). Delete them once the controllers pass real data.

## Project structure

```
URL_Shortener/
├── app.js                  # Express setup, middleware order, listen
├── routes/
│   └── rhome.js            # /, /error, /stats/:code
├── controllers/
│   ├── home_controller.js  # home, error and stats pages
│   └── 404_controller.js   # catch-all for unknown routes
├── models/                 # Sequelize models (empty for now)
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

## Planned routes

Fixed routes must be registered before the catch-all `GET /:code`, or it swallows them.

| Method and path | Behavior | Status codes |
|---|---|---|
| `GET /` | Home page with the form | 200 |
| `POST /shorten` | Validate, create the link, show the result | 201, 400, 409, 429 |
| `GET /stats/:code` | Analytics page | 200, 404 |
| `POST /links/:code/delete` | Delete a link and its clicks | 302, 404 |
| `GET /:code` | Look up, check expiry, redirect, log the click | 302, 404, 410 |

## Data model (planned)

- **links**: `id`, `code` (unique index, case-sensitive), `targetUrl`, `clickCount`, `expiresAt`, `createdAt`, `updatedAt`
- **clicks**: `id`, `linkId` (index on `linkId, clickedAt`), `clickedAt`, `referrer`, `userAgent`

A `Link` has many `Click`s. See [PRD.md](PRD.md#5-data-model-sequelize-mysql) for column types and notes.

## Design notes

The interface is deliberately plain, with one loud moment. When a link is created, the long address is eaten away from the right and the short code is marked with a highlighter. It plays once, and it is skipped when the visitor prefers reduced motion. Everywhere else the page stays quiet: left-aligned type, a fog-grey background, navy ink, and cobalt for actions. Archivo (condensed for headlines) carries the voice, and Martian Mono appears only where the content really is code, which means URLs and short codes.

The pages work at phone width, keep visible keyboard focus, and the delete button works even with JavaScript off.

## Roadmap

| Milestone | Scope |
|---|---|
| M1 | Shorten a URL, redirect, count clicks, validate input |
| M2 | Click log, stats page and chart, custom alias, expiring links |
| M3 | Rate limiting, abuse protection, public deployment |
| M4 (optional) | Accounts and per-user dashboards |

Each milestone ends in a working, committed state, so the project can stop after any of them.

## Open questions

- Should stats pages stay public to anyone who knows the code, or be private to the creator? Until accounts exist, anyone with `/stats/:code` can see them. The home page says so plainly.
- Which hosting provider, given that MySQL hosting is often paid?

## License

ISC. Built by YeXing_ as part of a full-stack learning journey.
