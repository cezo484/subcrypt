// SubCrypt core logic. Pure functions plus a small store.
// No DOM access and no storage access in the pure functions, so the same
// module runs in the browser and in the Node test suite.

export const ZOMBIE_DAYS = 60;

export const CYCLES = ["weekly", "monthly", "quarterly", "yearly"];

export const CURRENCIES = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  TRY: "₺",
};

export const CATEGORIES = [
  "Streaming",
  "Music",
  "Software",
  "Games",
  "Fitness",
  "News",
  "Storage",
  "Other",
];

const MONTHS_PER_YEAR = 12;
const WEEKS_PER_YEAR = 52;
const QUARTERS_PER_YEAR = 4;

export function roundCents(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(amount, currency) {
  const symbol = CURRENCIES[currency] || "";
  return `${symbol}${roundCents(amount).toFixed(2)}`;
}

export function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function todayISO(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

// Calculate the next renewal date for a subscription cycle starting from a given date.
// Returns an ISO date string for the next billing date.
export function calculateNextRenewal(cycle, fromDate = todayISO()) {
  if (!isValidDateString(fromDate)) return null;
  if (!CYCLES.includes(cycle)) return null;
  
  const date = new Date(`${fromDate}T00:00:00Z`);
  
  switch (cycle) {
    case "weekly":
      date.setUTCDate(date.getUTCDate() + 7);
      break;
    case "monthly":
      date.setUTCMonth(date.getUTCMonth() + 1);
      break;
    case "quarterly":
      date.setUTCMonth(date.getUTCMonth() + 3);
      break;
    case "yearly":
      date.setUTCFullYear(date.getUTCFullYear() + 1);
      break;
  }
  
  return date.toISOString().slice(0, 10);
}

// Whole days between two ISO dates, computed in UTC so daylight saving
// changes never shift the result by one.
export function daysSince(dateStr, today = todayISO()) {
  if (!isValidDateString(dateStr) || !isValidDateString(today)) return null;
  const start = Date.parse(`${dateStr}T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  return Math.floor((end - start) / 86400000);
}

export function monthlyCost(sub) {
  const cost = Number(sub.cost);
  if (!Number.isFinite(cost)) return 0;
  switch (sub.cycle) {
    case "weekly":
      return roundCents((cost * WEEKS_PER_YEAR) / MONTHS_PER_YEAR);
    case "quarterly":
      return roundCents((cost * QUARTERS_PER_YEAR) / MONTHS_PER_YEAR);
    case "yearly":
      return roundCents(cost / MONTHS_PER_YEAR);
    case "monthly":
    default:
      return roundCents(cost);
  }
}

// A zombie is an active subscription not used for ZOMBIE_DAYS or more.
// With no last used date, the clock starts at the creation date.
export function isZombie(sub, today = todayISO()) {
  const anchor = sub.lastUsed || sub.createdAt;
  if (!anchor) return false;
  const days = daysSince(anchor, today);
  if (days === null) return false;
  return days >= ZOMBIE_DAYS;
}

export function validateSubscription(input) {
  const errors = [];
  if (!input || typeof input !== "object") return ["Subscription data is missing."];
  if (!input.name || !String(input.name).trim()) {
    errors.push("Name is required.");
  }
  const cost = Number(input.cost);
  if (!Number.isFinite(cost) || cost <= 0) {
    errors.push("Cost must be a number above zero.");
  }
  if (!CURRENCIES[input.currency]) {
    errors.push("Currency must be USD, EUR, GBP, or TRY.");
  }
  if (!CYCLES.includes(input.cycle)) {
    errors.push("Billing cycle must be weekly, monthly, quarterly, or yearly.");
  }
  if (!isValidDateString(input.nextRenewal)) {
    errors.push("Next renewal must be a valid date.");
  }
  if (input.lastUsed && !isValidDateString(input.lastUsed)) {
    errors.push("Last used must be a valid date.");
  }
  return errors;
}

export function newId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `sub-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

export function createSubscription(input, id = newId(), createdAt = todayISO()) {
  return {
    id,
    name: String(input.name).trim(),
    cost: Number(input.cost),
    currency: input.currency,
    cycle: input.cycle,
    nextRenewal: input.nextRenewal,
    category: input.category && String(input.category).trim() ? String(input.category).trim() : "Other",
    lastUsed: input.lastUsed || "",
    notes: input.notes ? String(input.notes) : "",
    createdAt,
  };
}

export function defaultEpitaph(sub) {
  const monthly = formatMoney(monthlyCost(sub), sub.currency);
  return `Here lies ${sub.name}. It took ${monthly} every month and gave nothing back.`;
}

export function burySubscription(sub, epitaph, buriedOn = todayISO()) {
  return {
    ...sub,
    buriedOn,
    epitaph: epitaph && epitaph.trim() ? epitaph.trim() : defaultEpitaph(sub),
  };
}

// Totals never mix currencies. Each currency gets its own line.
export function totalsByCurrency(subs) {
  const totals = {};
  for (const sub of subs) {
    totals[sub.currency] = roundCents((totals[sub.currency] || 0) + monthlyCost(sub));
  }
  return totals;
}

export function yearlyProjection(subs) {
  const monthly = totalsByCurrency(subs);
  const yearly = {};
  for (const [currency, amount] of Object.entries(monthly)) {
    yearly[currency] = roundCents(amount * MONTHS_PER_YEAR);
  }
  return yearly;
}

export function spendByCategory(subs) {
  const byCategory = {};
  for (const sub of subs) {
    const key = `${sub.category} (${sub.currency})`;
    byCategory[key] = roundCents((byCategory[key] || 0) + monthlyCost(sub));
  }
  return Object.entries(byCategory)
    .map(([label, amount]) => ({ label, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function upcomingRenewals(subs, today = todayISO(), days = 30) {
  return subs
    .filter((sub) => {
      const inDays = daysSince(today, sub.nextRenewal);
      return inDays !== null && inDays >= 0 && inDays <= days;
    })
    .map((sub) => ({ sub, inDays: daysSince(today, sub.nextRenewal) }))
    .sort((a, b) => a.inDays - b.inDays);
}

export function zombieDrain(subs, today = todayISO()) {
  return totalsByCurrency(subs.filter((sub) => isZombie(sub, today)));
}

export function sortSubscriptions(subs, sortBy = "cost") {
  const list = [...subs];
  if (sortBy === "renewal") {
    return list.sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal));
  }
  if (sortBy === "name") {
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }
  return list.sort((a, b) => monthlyCost(b) - monthlyCost(a));
}

export function filterSubscriptions(subs, { query = "", category = "all" } = {}) {
  const needle = query.trim().toLowerCase();
  return subs.filter((sub) => {
    if (category !== "all" && sub.category !== category) return false;
    if (needle && !sub.name.toLowerCase().includes(needle)) return false;
    return true;
  });
}

export function exportData(state) {
  return JSON.stringify({ version: 1, subscriptions: state.subscriptions, buried: state.buried }, null, 2);
}

export function parseImport(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
  if (!data || typeof data !== "object" || !Array.isArray(data.subscriptions) || !Array.isArray(data.buried)) {
    return { ok: false, error: "That file does not look like a SubCrypt backup." };
  }
  for (const sub of [...data.subscriptions, ...data.buried]) {
    const errors = validateSubscription(sub);
    if (errors.length > 0 || !sub.id) {
      return { ok: false, error: `One record is invalid: ${sub.name || "unnamed"} (${errors.join(" ") || "missing id"}).` };
    }
  }
  return { ok: true, state: { subscriptions: data.subscriptions, buried: data.buried } };
}

// Demo data: a realistic mix, including two zombies and one buried record.
export function demoData(today = todayISO()) {
  const shift = (days) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  const subscriptions = [
    { name: "StreamFlix", cost: 15.49, currency: "USD", cycle: "monthly", nextRenewal: shift(6), category: "Streaming", lastUsed: shift(-2), notes: "Family plan" },
    { name: "CloudBox Pro", cost: 99.99, currency: "USD", cycle: "yearly", nextRenewal: shift(41), category: "Storage", lastUsed: shift(-1), notes: "2 TB plan" },
    { name: "GymFlex", cost: 29.0, currency: "USD", cycle: "monthly", nextRenewal: shift(12), category: "Fitness", lastUsed: shift(-84), notes: "" },
    { name: "PixelMag", cost: 9.99, currency: "USD", cycle: "monthly", nextRenewal: shift(3), category: "News", lastUsed: shift(-120), notes: "" },
    { name: "CodePad", cost: 12.0, currency: "USD", cycle: "monthly", nextRenewal: shift(19), category: "Software", lastUsed: shift(-5), notes: "" },
    { name: "TuneWave", cost: 11.99, currency: "USD", cycle: "monthly", nextRenewal: shift(9), category: "Music", lastUsed: shift(-0), notes: "" },
    { name: "LootChest", cost: 7.5, currency: "EUR", cycle: "weekly", nextRenewal: shift(2), category: "Games", lastUsed: shift(-11), notes: "" },
    { name: "NewsDaily", cost: 4.99, currency: "USD", cycle: "monthly", nextRenewal: shift(24), category: "News", lastUsed: shift(-30), notes: "" },
  ].map((input, index) => createSubscription(input, `demo-${index + 1}`, shift(-200)));
  const buried = [
    burySubscription(
      createSubscription({ name: "MealBox", cost: 59.99, currency: "USD", cycle: "monthly", nextRenewal: shift(15), category: "Other", lastUsed: shift(-90), notes: "" }, "demo-buried-1", shift(-300)),
      "Here lies MealBox. The boxes stopped coming. The charges did not.",
      shift(-45),
    ),
  ];
  return { subscriptions, buried };
}

// Store holds state and talks to storage through an adapter with
// getItem/setItem, so the browser passes localStorage and tests pass a map.
export class Store {
  constructor(adapter, key = "subcrypt-v1") {
    this.adapter = adapter;
    this.key = key;
    this.state = { subscriptions: [], buried: [] };
    this.load();
  }

  load() {
    try {
      const raw = this.adapter.getItem(this.key);
      if (!raw) return;
      const parsed = parseImport(raw);
      if (parsed.ok) this.state = parsed.state;
    } catch {
      this.state = { subscriptions: [], buried: [] };
    }
  }

  save() {
    this.adapter.setItem(this.key, exportData(this.state));
  }

  add(input) {
    const errors = validateSubscription(input);
    if (errors.length > 0) return { ok: false, errors };
    const sub = createSubscription(input);
    this.state.subscriptions.push(sub);
    this.save();
    return { ok: true, sub };
  }

  update(id, input) {
    const errors = validateSubscription(input);
    if (errors.length > 0) return { ok: false, errors };
    const index = this.state.subscriptions.findIndex((sub) => sub.id === id);
    if (index === -1) return { ok: false, errors: ["Subscription not found."] };
    const kept = this.state.subscriptions[index];
    this.state.subscriptions[index] = { ...createSubscription(input, kept.id, kept.createdAt) };
    this.save();
    return { ok: true, sub: this.state.subscriptions[index] };
  }

  remove(id) {
    const before = this.state.subscriptions.length;
    this.state.subscriptions = this.state.subscriptions.filter((sub) => sub.id !== id);
    if (this.state.subscriptions.length === before) return false;
    this.save();
    return true;
  }

  markUsedToday(id, today = todayISO()) {
    const sub = this.state.subscriptions.find((item) => item.id === id);
    if (!sub) return false;
    sub.lastUsed = today;
    this.save();
    return true;
  }

  bury(id, epitaph, buriedOn = todayISO()) {
    const index = this.state.subscriptions.findIndex((sub) => sub.id === id);
    if (index === -1) return { ok: false, errors: ["Subscription not found."] };
    const [sub] = this.state.subscriptions.splice(index, 1);
    const buried = burySubscription(sub, epitaph, buriedOn);
    this.state.buried.push(buried);
    this.save();
    return { ok: true, buried };
  }

  resurrect(id, nextRenewal) {
    const index = this.state.buried.findIndex((sub) => sub.id === id);
    if (index === -1) return { ok: false, errors: ["Buried subscription not found."] };
    if (!isValidDateString(nextRenewal)) {
      return { ok: false, errors: ["Next renewal must be a valid date."] };
    }
    const [buried] = this.state.buried.splice(index, 1);
    const { buriedOn, epitaph, ...sub } = buried;
    sub.nextRenewal = nextRenewal;
    sub.lastUsed = todayISO();
    this.state.subscriptions.push(sub);
    this.save();
    return { ok: true, sub };
  }

  importData(text) {
    const parsed = parseImport(text);
    if (!parsed.ok) return parsed;
    this.state = parsed.state;
    this.save();
    return { ok: true };
  }

  loadDemo(today = todayISO()) {
    this.state = demoData(today);
    this.save();
  }

  clear() {
    this.state = { subscriptions: [], buried: [] };
    this.save();
  }
}
