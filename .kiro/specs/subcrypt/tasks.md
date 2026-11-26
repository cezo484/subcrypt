# SubCrypt Implementation Tasks

- [x] 1. Set up the project skeleton
  - package.json with type module, test and start scripts, zero dependencies
  - server.js static server on port 3000
  - .gitignore that keeps .kiro tracked
  - MIT LICENSE
  - _Requirements: 7.1, 7.2_

- [x] 2. Build the core module (src/subscriptions.js)
  - Cycles, currencies, and symbols
  - monthlyCost with weekly, monthly, quarterly, yearly conversion
  - daysSince in UTC, isZombie with the 60 day rule and no-last-used fallback
  - validateSubscription with clear error strings
  - createSubscription, burySubscription, defaultEpitaph
  - totalsByCurrency, spendByCategory, upcomingRenewals, zombieDrain
  - Store class with an injectable storage adapter
  - _Requirements: 1.1, 1.2, 2.2, 3.1, 3.2, 4.1, 4.2_

- [x] 3. Write the test suites (test/subscriptions.test.js)
  - Money conversion for every cycle
  - Zombie boundary cases (59, 60, 61 days, no last used date)
  - Bury and resurrect round trip
  - Totals per currency and spend by category
  - Renewal window ordering
  - Validation errors and import/export round trip
  - _Requirements: 7.3_

- [x] 4. Build the page shell and dashboard (public/index.html, styles.css)
  - Graveyard theme: dark background, fog green accents, tombstone cards
  - Dashboard totals, zombie drain, money saved, next renewal
  - Category bar chart as inline SVG
  - Renewals in the next 30 days
  - _Requirements: 2.1, 2.3, 2.4_

- [x] 5. Build the subscription list, views, and form (public/app.js)
  - Add, edit, delete with confirm
  - Views: all, active, zombies, graveyard
  - Search, category filter, sort by cost, renewal, name
  - Mark zombie as used today
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 3.3, 3.4, 5.1, 5.2, 5.3, 5.4_

- [x] 6. Build the graveyard (bury and resurrect)
  - Bury flow with editable epitaph
  - Tombstone cards with name, dates, epitaph, monthly cost
  - Total monthly money saved
  - Resurrect back to the active list
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

- [x] 7. Add export, import, demo data, and clear
  - JSON export download and import with validation
  - Demo data set with a realistic mix, including zombies
  - Clear all with confirm
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [x] 8. Verify end to end
  - npm test passes
  - node server.js serves the page, add/edit/bury flow works in a real browser session
  - README with run instructions, category, and limitations
  - _Requirements: 7.1, 7.2, 7.3_
