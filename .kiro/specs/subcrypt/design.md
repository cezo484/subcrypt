# SubCrypt Design

## Overview

SubCrypt is a zero-dependency web app. The front end is plain HTML, CSS, and JavaScript. A tiny Node.js server serves the files for local use. All data lives in the browser's local storage. There is no build step, no database, and no network call after the page loads.

## Architecture

```
browser
  index.html        page shell, dashboard, list, graveyard, forms
  styles.css        graveyard theme, responsive layout
  app.js            UI wiring: render, events, storage calls
  ../src/subscriptions.js   shared core logic (also used by tests)

node
  server.js         static file server, zero dependencies, port 3000
  test/*.test.js    node:test suites against src/subscriptions.js
```

The server serves `public/` at `/` and `src/` at `/src/`, so the browser imports the same core module the tests use. One source of truth for money math, zombie detection, and validation.

## Components

### Core module (src/subscriptions.js)

Pure functions plus a small store. No DOM access, no storage access inside the pure functions.

- `CYCLES`: weekly, monthly, quarterly, yearly.
- `CURRENCIES`: USD, EUR, GBP, TRY with symbols.
- `monthlyCost(sub)`: converts any cycle to a monthly figure. Weekly uses 52 weeks per year, quarterly uses 4 quarters, yearly divides by 12. Result rounded to cents.
- `daysSince(dateStr, today)`: whole days between two ISO dates, computed in UTC to avoid daylight saving shifts.
- `isZombie(sub, today)`: true when an active subscription was last used 60 days ago or more. A subscription with no last used date counts from its creation date.
- `validateSubscription(input)`: returns a list of error strings. Empty list means valid. Checks name present, cost a positive number, cycle known, currency known, dates valid ISO dates.
- `createSubscription(input, id, createdAt)`: builds a record with defaults.
- `burySubscription(sub, epitaph, buriedOn)`: returns a buried record with burial date and epitaph.
- `defaultEpitaph(sub)`: builds an epitaph from name and monthly cost.
- `totalsByCurrency(subs)`: monthly totals grouped by currency. No currency conversion is ever guessed.
- `spendByCategory(subs)`: monthly totals grouped by category.
- `upcomingRenewals(subs, today, days)`: active subscriptions renewing within the window, nearest first.
- `zombieDrain(subs, today)`: monthly cost of all zombies, grouped by currency.
- `Store`: a class holding `{ subscriptions: [], buried: [] }` with add, update, remove, bury, resurrect, import, export, and clear. It takes a storage adapter so the browser passes localStorage and tests pass an in-memory map.

### UI (public/app.js)

- Renders the dashboard totals, the category bar chart (inline SVG, no library), the renewal list, the subscription list, and the graveyard.
- One form handles add and edit. Bury opens a small prompt for the epitaph with the generated default.
- All state changes go through the Store, then re-render. No framework.

### Server (server.js)

- Serves static files with correct content types. Blocks dot-directories. Port from `PORT`, default 3000.

## Data model

Subscription record:

```js
{
  id: "uuid",
  name: "StreamFlix",
  cost: 12.99,
  currency: "USD",
  cycle: "monthly",
  nextRenewal: "2026-12-05",
  category: "Streaming",
  lastUsed: "2026-11-10",   // "" means never recorded
  notes: "",
  createdAt: "2026-11-19"
}
```

Buried record: a subscription plus `buriedOn` (ISO date) and `epitaph` (string).

Categories are free text with a suggestion list: Streaming, Music, Software, Games, Fitness, News, Storage, Other.

## Correctness

- Money is stored as a plain number in major units and rounded to two decimals only when displayed or summed for display.
- Date math uses UTC midnight to avoid off-by-one errors around daylight saving changes.
- Totals never mix currencies. Each currency gets its own total line.

## Testing strategy

- `node:test` with `node:assert/strict`. No test framework dependency.
- Suites cover: monthly conversion for every cycle, zombie detection including the no-last-used case and the exact 60 day boundary, bury and resurrect round trip, totals per currency, spend by category, renewal window ordering, validation errors, import and export round trip, and store persistence through the adapter.
