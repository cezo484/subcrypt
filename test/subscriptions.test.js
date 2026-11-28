import test from "node:test";
import assert from "node:assert/strict";
import {
  CURRENCIES,
  Store,
  burySubscription,
  calculateNextRenewal,
  createSubscription,
  daysSince,
  defaultEpitaph,
  demoData,
  exportData,
  filterSubscriptions,
  formatMoney,
  isValidDateString,
  isZombie,
  monthlyCost,
  newId,
  parseImport,
  roundCents,
  sortSubscriptions,
  spendByCategory,
  totalsByCurrency,
  upcomingRenewals,
  validateSubscription,
  yearlyProjection,
  zombieDrain,
} from "../src/subscriptions.js";

const TODAY = "2026-11-19";

function shift(days, from = TODAY) {
  const date = new Date(`${from}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function makeSub(overrides = {}) {
  return createSubscription(
    {
      name: "TestSub",
      cost: 10,
      currency: "USD",
      cycle: "monthly",
      nextRenewal: shift(10),
      category: "Software",
      lastUsed: shift(-5),
      notes: "",
      ...overrides,
    },
    overrides.id || "test-1",
    overrides.createdAt || shift(-100),
  );
}

function memoryAdapter() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
  };
}

test("roundCents rounds half cents up", () => {
  assert.equal(roundCents(10.005), 10.01);
  assert.equal(roundCents(10.004), 10);
  assert.equal(roundCents(0.1 + 0.2), 0.3);
});

test("formatMoney uses the right symbol and two decimals", () => {
  assert.equal(formatMoney(12.5, "USD"), "$12.50");
  assert.equal(formatMoney(12.5, "EUR"), "€12.50");
  assert.equal(formatMoney(12.5, "TRY"), "₺12.50");
  assert.equal(formatMoney(0, "GBP"), "£0.00");
});

test("isValidDateString rejects bad dates", () => {
  assert.equal(isValidDateString("2026-11-19"), true);
  assert.equal(isValidDateString("2026-02-29"), false);
  assert.equal(isValidDateString("2026-13-01"), false);
  assert.equal(isValidDateString("19/11/2026"), false);
  assert.equal(isValidDateString(""), false);
  assert.equal(isValidDateString(null), false);
});

test("daysSince counts whole days and handles DST boundaries", () => {
  assert.equal(daysSince("2026-11-19", "2026-11-19"), 0);
  assert.equal(daysSince("2026-11-18", "2026-11-19"), 1);
  assert.equal(daysSince("2026-10-25", "2026-11-19"), 25);
  assert.equal(daysSince("2026-11-20", "2026-11-19"), -1);
  assert.equal(daysSince("bad", "2026-11-19"), null);
});

test("calculateNextRenewal computes the next billing date for each cycle", () => {
  assert.equal(calculateNextRenewal("weekly", "2026-11-19"), "2026-11-26");
  assert.equal(calculateNextRenewal("monthly", "2026-11-19"), "2026-12-19");
  assert.equal(calculateNextRenewal("quarterly", "2026-11-19"), "2027-02-19");
  assert.equal(calculateNextRenewal("yearly", "2026-11-19"), "2027-11-19");
});

test("calculateNextRenewal handles month-end edge cases", () => {
  // January 31 + 1 month should give Feb 28 (or Mar 3 depending on Date behavior)
  const feb = calculateNextRenewal("monthly", "2026-01-31");
  assert.ok(feb === "2026-02-28" || feb === "2026-03-03");
  
  // Leap year: Jan 31, 2028 + 1 month
  const leap = calculateNextRenewal("monthly", "2028-01-31");
  assert.ok(leap === "2028-02-29" || leap === "2028-03-02");
  
  // Weekly from month-end should just add 7 days
  assert.equal(calculateNextRenewal("weekly", "2026-11-30"), "2026-12-07");
});

test("calculateNextRenewal rejects invalid input", () => {
  assert.equal(calculateNextRenewal("daily", "2026-11-19"), null);
  assert.equal(calculateNextRenewal("monthly", "not-a-date"), null);
  assert.equal(calculateNextRenewal("monthly", "2026-13-01"), null);
  assert.equal(calculateNextRenewal("", "2026-11-19"), null);
});

test("monthlyCost converts every cycle", () => {
  assert.equal(monthlyCost(makeSub({ cost: 10, cycle: "monthly" })), 10);
  assert.equal(monthlyCost(makeSub({ cost: 120, cycle: "yearly" })), 10);
  assert.equal(monthlyCost(makeSub({ cost: 30, cycle: "quarterly" })), 10);
  assert.equal(monthlyCost(makeSub({ cost: 10, cycle: "weekly" })), 43.33);
  assert.equal(monthlyCost(makeSub({ cost: 7.5, cycle: "weekly" })), 32.5);
});

test("isZombie flags unused subscriptions at 60 days", () => {
  assert.equal(isZombie(makeSub({ lastUsed: shift(-59) }), TODAY), false);
  assert.equal(isZombie(makeSub({ lastUsed: shift(-60) }), TODAY), true);
  assert.equal(isZombie(makeSub({ lastUsed: shift(-61) }), TODAY), true);
  assert.equal(isZombie(makeSub({ lastUsed: shift(-1) }), TODAY), false);
});

test("isZombie falls back to creation date when last used is empty", () => {
  assert.equal(isZombie(makeSub({ lastUsed: "", createdAt: shift(-59) }), TODAY), false);
  assert.equal(isZombie(makeSub({ lastUsed: "", createdAt: shift(-60) }), TODAY), true);
});

test("validateSubscription catches bad input", () => {
  assert.deepEqual(validateSubscription(null), ["Subscription data is missing."]);
  const missing = validateSubscription({ cost: 10, currency: "USD", cycle: "monthly", nextRenewal: "2026-12-01" });
  assert.ok(missing.includes("Name is required."));
  const badCost = validateSubscription(makeSub({ cost: 0 }));
  assert.ok(badCost.includes("Cost must be a number above zero."));
  const badCurrency = validateSubscription(makeSub({ currency: "BTC" }));
  assert.ok(badCurrency.includes("Currency must be USD, EUR, GBP, or TRY."));
  const badCycle = validateSubscription(makeSub({ cycle: "daily" }));
  assert.ok(badCycle.includes("Billing cycle must be weekly, monthly, quarterly, or yearly."));
  const badDate = validateSubscription(makeSub({ nextRenewal: "not-a-date" }));
  assert.ok(badDate.includes("Next renewal must be a valid date."));
  assert.deepEqual(validateSubscription(makeSub({})), []);
});

test("createSubscription trims and defaults", () => {
  const sub = createSubscription({ name: "  Padded  ", cost: "9.99", currency: "EUR", cycle: "yearly", nextRenewal: "2027-01-01" });
  assert.equal(sub.name, "Padded");
  assert.equal(sub.cost, 9.99);
  assert.equal(sub.category, "Other");
  assert.equal(sub.lastUsed, "");
  assert.equal(sub.notes, "");
  assert.ok(sub.id.length > 0);
  assert.ok(sub.createdAt.length === 10);
});

test("defaultEpitaph names the subscription and its monthly cost", () => {
  const text = defaultEpitaph(makeSub({ name: "StreamFlix", cost: 15.49, cycle: "monthly" }));
  assert.ok(text.includes("StreamFlix"));
  assert.ok(text.includes("$15.49"));
});

test("burySubscription keeps the record and adds burial data", () => {
  const buried = burySubscription(makeSub({}), "", "2026-11-19");
  assert.equal(buried.buriedOn, "2026-11-19");
  assert.ok(buried.epitaph.includes("TestSub"));
  const custom = burySubscription(makeSub({}), "Gone but not forgotten.", "2026-11-18");
  assert.equal(custom.epitaph, "Gone but not forgotten.");
});

test("totalsByCurrency never mixes currencies", () => {
  const subs = [
    makeSub({ id: "a", cost: 10, currency: "USD" }),
    makeSub({ id: "b", cost: 20, currency: "USD" }),
    makeSub({ id: "c", cost: 5, currency: "EUR" }),
  ];
  assert.deepEqual(totalsByCurrency(subs), { USD: 30, EUR: 5 });
  assert.deepEqual(totalsByCurrency([]), {});
});

test("yearlyProjection multiplies monthly totals by 12", () => {
  const subs = [makeSub({ cost: 10, currency: "USD" })];
  assert.deepEqual(yearlyProjection(subs), { USD: 120 });
});

test("spendByCategory groups and sorts by amount", () => {
  const subs = [
    makeSub({ id: "a", cost: 10, category: "Music" }),
    makeSub({ id: "b", cost: 25, category: "Streaming" }),
    makeSub({ id: "c", cost: 5, category: "Music" }),
  ];
  const result = spendByCategory(subs);
  assert.equal(result[0].label, "Streaming (USD)");
  assert.equal(result[0].amount, 25);
  assert.equal(result[1].label, "Music (USD)");
  assert.equal(result[1].amount, 15);
});

test("upcomingRenewals returns the next 30 days, nearest first", () => {
  const subs = [
    makeSub({ id: "a", nextRenewal: shift(20) }),
    makeSub({ id: "b", nextRenewal: shift(2) }),
    makeSub({ id: "c", nextRenewal: shift(40) }),
    makeSub({ id: "d", nextRenewal: shift(-3) }),
  ];
  const result = upcomingRenewals(subs, TODAY, 30);
  assert.deepEqual(result.map((item) => item.sub.id), ["b", "a"]);
  assert.deepEqual(result.map((item) => item.inDays), [2, 20]);
});

test("zombieDrain sums only zombies", () => {
  const subs = [
    makeSub({ id: "a", cost: 10, lastUsed: shift(-90) }),
    makeSub({ id: "b", cost: 20, lastUsed: shift(-5) }),
    makeSub({ id: "c", cost: 5, currency: "EUR", lastUsed: shift(-70) }),
  ];
  assert.deepEqual(zombieDrain(subs, TODAY), { USD: 10, EUR: 5 });
});

test("sortSubscriptions orders by cost, renewal, or name", () => {
  const subs = [
    makeSub({ id: "a", name: "Beta", cost: 5, nextRenewal: shift(20) }),
    makeSub({ id: "b", name: "Alpha", cost: 30, nextRenewal: shift(2) }),
    makeSub({ id: "c", name: "Gamma", cost: 10, nextRenewal: shift(10) }),
  ];
  assert.deepEqual(sortSubscriptions(subs, "cost").map((s) => s.id), ["b", "c", "a"]);
  assert.deepEqual(sortSubscriptions(subs, "renewal").map((s) => s.id), ["b", "c", "a"]);
  assert.deepEqual(sortSubscriptions(subs, "name").map((s) => s.id), ["b", "a", "c"]);
});

test("filterSubscriptions matches name and category", () => {
  const subs = [
    makeSub({ id: "a", name: "StreamFlix", category: "Streaming" }),
    makeSub({ id: "b", name: "TuneWave", category: "Music" }),
  ];
  assert.deepEqual(filterSubscriptions(subs, { query: "stream" }).map((s) => s.id), ["a"]);
  assert.deepEqual(filterSubscriptions(subs, { category: "Music" }).map((s) => s.id), ["b"]);
  assert.deepEqual(filterSubscriptions(subs, { query: "wave", category: "Streaming" }), []);
  assert.equal(filterSubscriptions(subs, {}).length, 2);
});

test("export and import round trip", () => {
  const state = { subscriptions: [makeSub({ id: "a" })], buried: [] };
  const parsed = parseImport(exportData(state));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.state.subscriptions[0].name, "TestSub");
});

test("parseImport rejects bad files without touching state", () => {
  assert.equal(parseImport("not json").ok, false);
  assert.equal(parseImport("{}").ok, false);
  assert.equal(parseImport(JSON.stringify({ subscriptions: [{ name: "NoId" }], buried: [] })).ok, false);
  const badCost = parseImport(JSON.stringify({ subscriptions: [makeSub({ cost: -5 })], buried: [] }));
  assert.equal(badCost.ok, false);
});

test("newId returns unique values", () => {
  assert.notEqual(newId(), newId());
});

test("demoData has zombies and a buried record", () => {
  const data = demoData(TODAY);
  assert.ok(data.subscriptions.length >= 5);
  assert.ok(data.buried.length >= 1);
  const zombies = data.subscriptions.filter((sub) => isZombie(sub, TODAY));
  assert.ok(zombies.length >= 2);
  assert.ok(data.buried[0].epitaph.length > 0);
});

test("Store add, update, remove, and persistence", () => {
  const adapter = memoryAdapter();
  const store = new Store(adapter);
  const added = store.add({ name: "A", cost: 10, currency: "USD", cycle: "monthly", nextRenewal: "2026-12-01", category: "Software", lastUsed: "", notes: "" });
  assert.equal(added.ok, true);
  const bad = store.add({ name: "", cost: 10, currency: "USD", cycle: "monthly", nextRenewal: "2026-12-01" });
  assert.equal(bad.ok, false);
  assert.equal(store.state.subscriptions.length, 1);
  const updated = store.update(added.sub.id, { name: "A2", cost: 12, currency: "USD", cycle: "monthly", nextRenewal: "2026-12-02", category: "Software", lastUsed: "", notes: "" });
  assert.equal(updated.ok, true);
  assert.equal(store.state.subscriptions[0].name, "A2");
  assert.equal(store.update("missing", { name: "X", cost: 1, currency: "USD", cycle: "monthly", nextRenewal: "2026-12-01" }).ok, false);
  const again = new Store(adapter);
  assert.equal(again.state.subscriptions.length, 1);
  assert.equal(again.state.subscriptions[0].name, "A2");
  assert.equal(again.remove(added.sub.id), true);
  assert.equal(again.remove(added.sub.id), false);
  assert.equal(again.state.subscriptions.length, 0);
});

test("Store markUsedToday clears the zombie flag", () => {
  const adapter = memoryAdapter();
  const store = new Store(adapter);
  store.loadDemo(TODAY);
  const zombie = store.state.subscriptions.find((sub) => isZombie(sub, TODAY));
  assert.ok(zombie);
  assert.equal(store.markUsedToday(zombie.id, TODAY), true);
  assert.equal(isZombie(store.state.subscriptions.find((sub) => sub.id === zombie.id), TODAY), false);
});

test("Store bury and resurrect round trip", () => {
  const adapter = memoryAdapter();
  const store = new Store(adapter);
  store.loadDemo(TODAY);
  const activeBefore = store.state.subscriptions.length;
  const buriedBefore = store.state.buried.length;
  const target = store.state.subscriptions[0];
  const buried = store.bury(target.id, "Rest in peace.", TODAY);
  assert.equal(buried.ok, true);
  assert.equal(store.state.subscriptions.length, activeBefore - 1);
  assert.equal(store.state.buried.length, buriedBefore + 1);
  assert.equal(store.state.buried.at(-1).epitaph, "Rest in peace.");
  assert.equal(store.bury("missing", "", TODAY).ok, false);
  const badDate = store.resurrect(target.id, "not-a-date");
  assert.equal(badDate.ok, false);
  const back = store.resurrect(target.id, shift(14));
  assert.equal(back.ok, true);
  assert.equal(store.state.subscriptions.length, activeBefore);
  assert.equal(store.state.buried.length, buriedBefore);
  assert.equal(back.sub.nextRenewal, shift(14));
  assert.equal(store.resurrect(target.id, shift(14)).ok, false);
});

test("Store import replaces state only when valid", () => {
  const adapter = memoryAdapter();
  const store = new Store(adapter);
  store.loadDemo(TODAY);
  const count = store.state.subscriptions.length;
  assert.equal(store.importData("garbage").ok, false);
  assert.equal(store.state.subscriptions.length, count);
  const exported = exportData({ subscriptions: [makeSub({ id: "x" })], buried: [] });
  assert.equal(store.importData(exported).ok, true);
  assert.equal(store.state.subscriptions.length, 1);
});

test("Store loadDemo and clear", () => {
  const adapter = memoryAdapter();
  const store = new Store(adapter);
  store.loadDemo(TODAY);
  assert.ok(store.state.subscriptions.length > 0);
  store.clear();
  assert.deepEqual(store.state, { subscriptions: [], buried: [] });
  const again = new Store(adapter);
  assert.deepEqual(again.state, { subscriptions: [], buried: [] });
});

test("CURRENCIES covers the supported set", () => {
  assert.deepEqual(Object.keys(CURRENCIES).sort(), ["EUR", "GBP", "TRY", "USD"]);
});
