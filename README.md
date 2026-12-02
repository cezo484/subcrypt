# SubCrypt

A graveyard for subscriptions. SubCrypt tracks every recurring payment in one place, shows the real monthly burn, flags subscriptions you pay for but never use, and turns cancelling into a small ritual: the subscription gets buried in a graveyard with an epitaph, and the money saved is counted.

Built with Kiro for Kiroween 2026. Category: **Costume Contest**.

## What it does

- Add, edit, and delete subscriptions: name, cost, currency (USD, EUR, GBP, TRY), billing cycle (weekly, monthly, quarterly, yearly), next renewal, category, last used date, notes.
- Dashboard: total monthly burn, yearly projection, zombie count, and money saved.
- Zombies: subscriptions not used for 60 days or more get flagged, with their monthly drain. Mark one as used today to cure it.
- Graveyard: bury a cancelled subscription with an epitaph. Tombstones show name, dates, epitaph, and monthly saving. Resurrect any time.
- Renewals: everything renewing in the next 30 days, nearest first.
- Spend by category: a bar chart of monthly cost per category.
- Search, category filter, and sort by cost, renewal date, or name.
- Export and import your data as JSON. Load demo data to try it out.
- No account, no tracking, no network calls. Data stays in your browser's local storage.

## Run it

You need Node.js 20 or newer. No dependencies to install.

```bash
node server.js
```

Then open http://localhost:3000. To use another port:

```bash
PORT=8080 node server.js
```

## Tests

```bash
npm test
```

31 tests cover money conversion for every billing cycle, zombie detection including the 60 day boundary, bury and resurrect, totals per currency, spend by category, renewal ordering, next-renewal date calculation, validation, and import/export round trips.

## Project layout

```
server.js           static server, zero dependencies
public/             index.html, styles.css, app.js (the app)
src/                subscriptions.js (core logic, shared by app and tests)
test/               subscriptions.test.js
.kiro/              specs, steering docs, hooks (spec-driven workflow)
docs/               KIRO-USAGE.md, CREDITS.md
```

## How it was built

Spec-driven development with Kiro. The spec lives in `.kiro/specs/subcrypt/`: requirements first, then design, then a task list. Steering docs in `.kiro/steering/` set the product, tech, and structure rules. `.kiro/hooks/test-on-save.json` wires the test suite to run after edits. See `docs/KIRO-USAGE.md` for the full write-up, including the real authenticated Kiro session record from 28 Nov 2026.

## Known limitations

- Totals never mix currencies. If you track subscriptions in more than one currency, each gets its own total line. No exchange rate is ever guessed.
- Data lives only in the browser you used. Use Export to move it to another browser.
- Renewal dates are dates you enter. SubCrypt does not connect to any bank or store.
- The zombie threshold is fixed at 60 days.
