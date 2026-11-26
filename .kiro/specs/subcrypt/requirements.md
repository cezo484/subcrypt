# SubCrypt Requirements

## Introduction

SubCrypt is a subscription graveyard. People sign up for streaming, apps, gyms, and boxes, then forget them. The money keeps leaving every month. SubCrypt tracks every recurring subscription in one place, shows the real monthly burn, flags subscriptions that are paid but unused, and turns cancelling into a small ritual: the subscription gets buried in a graveyard with an epitaph, and the money saved is counted.

The app is a single-page web app. It runs in the browser with no account and no server database. Data lives in the browser's local storage, and the user can export and import it as JSON.

Category: Costume Contest (Kiroween 2026). The graveyard design is the costume: dark, foggy, tombstones for cancelled subscriptions, zombies for unused ones. The spooky elements carry meaning. A zombie is a subscription that drains money while nobody uses it. A tombstone is a cancelled subscription. Burying one is the cancel action.

## Glossary

- Subscription: a recurring payment with a name, cost, billing cycle, renewal date, category, and last used date.
- Active subscription: a subscription the user still pays for.
- Zombie: an active subscription not used for 60 days or more.
- Buried subscription: a cancelled subscription, kept in the graveyard with a burial date and an epitaph.
- Monthly burn: the sum of all active subscriptions converted to a monthly cost.
- Money saved: the monthly cost of buried subscriptions, counted from the burial date.

## Requirements

### Requirement 1: Manage subscriptions

**User Story:** As a user, I want to add, edit, and delete my subscriptions, so I have one true list of what I pay for.

#### Acceptance Criteria

1. WHEN the user adds a subscription THEN the app stores its name, cost, currency, billing cycle, next renewal date, category, last used date, and notes.
2. WHEN the user adds a subscription with a missing name, a cost of zero or less, or an invalid date THEN the app shows a clear error and does not save it.
3. WHEN the user edits a subscription THEN the app updates the stored record and refreshes every total.
4. WHEN the user deletes an active subscription THEN the app removes it after a confirm step.
5. WHEN the user opens the app again THEN the app loads the saved subscriptions from local storage.

### Requirement 2: See the real cost

**User Story:** As a user, I want to see what my subscriptions cost per month and per year, so I know the true size of the drain.

#### Acceptance Criteria

1. WHEN the dashboard loads THEN the app shows total monthly burn, total yearly projection, active count, and zombie count.
2. WHEN a subscription bills weekly, quarterly, or yearly THEN the app converts its cost to a monthly figure using 52 weeks, 4 quarters, and 12 months per year.
3. WHEN the user views spend by category THEN the app shows a bar chart of monthly cost per category.
4. WHEN the user views renewals THEN the app lists subscriptions renewing in the next 30 days, nearest first.

### Requirement 3: Find zombies

**User Story:** As a user, I want the app to flag subscriptions I pay for but never use, so I can cancel the worst offenders first.

#### Acceptance Criteria

1. WHEN an active subscription was last used 60 days ago or more THEN the app marks it as a zombie.
2. WHEN a subscription has no last used date THEN the app treats it as never used and marks it as a zombie after 60 days from its creation date.
3. WHEN the user opens the zombie view THEN the app lists zombies sorted by monthly drain, highest first, with days since last use.
4. WHEN the user marks a zombie as used today THEN the app clears the zombie flag and updates the last used date.

### Requirement 4: Bury cancelled subscriptions

**User Story:** As a user, I want to cancel a subscription and see it buried in a graveyard, so cancelling feels final and the saving is visible.

#### Acceptance Criteria

1. WHEN the user buries a subscription THEN the app moves it to the graveyard with a burial date and an epitaph, and removes it from active totals.
2. WHEN the user buries a subscription THEN the app generates a default epitaph from the subscription name and monthly cost, and the user can edit it.
3. WHEN the user views the graveyard THEN the app shows buried subscriptions as tombstones with name, dates, epitaph, and monthly cost.
4. WHEN the user views the graveyard THEN the app shows total monthly money saved by all buried subscriptions.
5. WHEN the user resurrects a buried subscription THEN the app returns it to the active list with a fresh renewal date prompt.

### Requirement 5: Search, filter, and sort

**User Story:** As a user, I want to find a subscription fast, so a long list stays usable.

#### Acceptance Criteria

1. WHEN the user types in the search box THEN the list filters by subscription name.
2. WHEN the user picks a category filter THEN the list shows only that category.
3. WHEN the user switches views THEN the app shows all, active only, zombies only, or the graveyard.
4. WHEN the user picks a sort order THEN the app sorts by monthly cost, renewal date, or name.

### Requirement 6: Export, import, and demo data

**User Story:** As a user, I want to back up my data and try the app with sample data, so I never lose my list and can see how it works.

#### Acceptance Criteria

1. WHEN the user exports THEN the app downloads a JSON file with all subscriptions and buried records.
2. WHEN the user imports a valid JSON file THEN the app replaces the current data and refreshes the view.
3. WHEN the user imports an invalid file THEN the app shows an error and keeps the current data.
4. WHEN the user loads demo data THEN the app fills the list with a realistic sample set.
5. WHEN the user clears all data THEN the app empties the store after a confirm step.

### Requirement 7: Run anywhere with no build step

**User Story:** As a user, I want to run the app with one command and no install step, so trying it takes seconds.

#### Acceptance Criteria

1. WHEN the user runs `node server.js` THEN the app serves on a local port with no dependencies to install.
2. WHEN the user opens the page THEN the app works with JavaScript only, with no network calls.
3. WHEN the user runs `npm test` THEN the test suite passes and covers money math, zombie detection, bury and resurrect, totals, and validation.
