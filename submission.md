# SubCrypt — Kiroween 2026 Submission

Category: Costume Contest

## Project name

SubCrypt

## Tagline

A graveyard for subscriptions. See what you pay for, find the zombies, bury the dead weight.

## What it does

SubCrypt tracks every recurring payment in one place. It shows the real monthly burn and a yearly projection, flags subscriptions you pay for but never use, and turns cancelling into a small ritual: the subscription gets buried in a graveyard with an epitaph, and the money saved is counted.

- Add, edit, and delete subscriptions: name, cost, currency (USD, EUR, GBP, TRY), billing cycle (weekly, monthly, quarterly, yearly), next renewal, category, last used date, notes.
- Dashboard: total monthly burn, yearly projection, zombie count, and money saved.
- Zombies: subscriptions not used for 60 days or more get flagged, with their monthly drain. Mark one as used today to cure it.
- Graveyard: bury a cancelled subscription with an epitaph. Tombstones show name, dates, epitaph, and monthly saving. Resurrect any time.
- Renewals: everything renewing in the next 30 days, nearest first.
- Spend by category: a bar chart of monthly cost per category.
- Search, category filter, and sort by cost, renewal date, or name.
- Export and import your data as JSON. Load demo data to try it out.
- No account, no tracking, no network calls. Data stays in your browser's local storage.

Totals never mix currencies. Each currency gets its own total line, and no exchange rate is ever guessed.

## How it was built

Built with Kiro using spec-driven development. The spec lives in `.kiro/specs/subcrypt/`: requirements first, then design, then a task list. Steering docs in `.kiro/steering/` set the product, tech, and structure rules. A hook in `.kiro/hooks/` runs the test suite after edits. The app is plain HTML, CSS, and JavaScript with zero dependencies. Core logic lives in `src/subscriptions.js` and is shared by the app and the tests. 28 automated tests cover money conversion, zombie detection, bury and resurrect, totals, renewals, validation, and import/export.

## Links

- Live app: (pending deployment)
- GitHub repo: (pending: cezo484/subcrypt)
- Demo video: (pending YouTube upload; local file subcrypt-demo.mp4, 33 seconds)

## Try it

Open the live app and click "Load demo data". Two zombies are waiting. Switch to the Zombies view to see what they drain, then bury one and watch the graveyard and the money saved counter.
