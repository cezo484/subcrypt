// SubCrypt UI. Wires the page to the core Store. All money math, zombie
// detection, and validation live in ../src/subscriptions.js.
import {
  CATEGORIES,
  Store,
  daysSince,
  defaultEpitaph,
  filterSubscriptions,
  formatMoney,
  isZombie,
  monthlyCost,
  sortSubscriptions,
  spendByCategory,
  todayISO,
  totalsByCurrency,
  upcomingRenewals,
  validateSubscription,
  yearlyProjection,
  zombieDrain,
} from "./src/subscriptions.js";

const store = new Store(window.localStorage);

const state = {
  view: "all",
  query: "",
  category: "all",
  sortBy: "cost",
  editingId: null,
  buryId: null,
  resurrectId: null,
};

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function moneyLine(totals) {
  const entries = Object.entries(totals);
  if (entries.length === 0) return "0.00";
  return entries.map(([currency, amount]) => formatMoney(amount, currency)).join(" + ");
}

let toastTimer = null;
function toast(message, isError = false) {
  const el = $("toast");
  el.textContent = message;
  el.classList.toggle("error", isError);
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
}

function renderDashboard() {
  const today = todayISO();
  const active = store.state.subscriptions;
  const zombies = active.filter((sub) => isZombie(sub, today));
  const monthly = totalsByCurrency(active);
  const yearly = yearlyProjection(active);
  const drain = zombieDrain(active, today);
  const saved = totalsByCurrency(store.state.buried);

  $("statMonthly").textContent = `${moneyLine(monthly)} / mo`;
  $("statMonthlyNote").textContent = active.length === 1 ? "1 active subscription" : `${active.length} active subscriptions`;
  $("statYearly").textContent = `${moneyLine(yearly)} / yr`;
  $("statZombies").textContent = zombies.length === 0 ? "None. Good." : `${zombies.length} ${zombies.length === 1 ? "zombie" : "zombies"}`;
  $("statZombieDrain").textContent = zombies.length === 0
    ? "nothing drains unused"
    : `draining ${moneyLine(drain)} / mo`;
  $("statSaved").textContent = `${moneyLine(saved)} / mo`;
}

function renderChart() {
  const chart = $("chart");
  const rows = spendByCategory(store.state.subscriptions);
  if (rows.length === 0) {
    chart.innerHTML = '<p class="chart-empty">No spending yet. Add a subscription to see the breakdown.</p>';
    return;
  }
  const max = rows[0].amount;
  chart.innerHTML = rows.map((row) => {
    const width = max > 0 ? Math.max(4, Math.round((row.amount / max) * 100)) : 0;
    return `<div class="chart-row"><span class="chart-label">${escapeHtml(row.label)}</span>` +
      `<span class="chart-track"><span class="chart-bar" style="display:block;width:${width}%"></span></span>` +
      `<span class="chart-value">${escapeHtml(row.amount.toFixed(2))}</span></div>`;
  }).join("");
}

function renderRenewals() {
  const list = $("renewals");
  const today = todayISO();
  const items = upcomingRenewals(store.state.subscriptions, today, 30);
  if (items.length === 0) {
    list.innerHTML = '<li class="renewals-empty">Nothing renews in the next 30 days.</li>';
    return;
  }
  list.innerHTML = items.map(({ sub, inDays }) => {
    const label = inDays === 0 ? "today" : inDays === 1 ? "tomorrow" : `in ${inDays} days`;
    const soon = inDays <= 3 ? " soon" : "";
    return `<li><span>${escapeHtml(sub.name)} <span class="card-meta">${formatMoney(sub.cost, sub.currency)} / ${sub.cycle}</span></span>` +
      `<span class="renewal-days${soon}">${label}</span></li>`;
  }).join("");
}

function categoryOptions() {
  const select = $("categoryFilter");
  const used = [...new Set(store.state.subscriptions.map((sub) => sub.category))].sort();
  const keep = state.category;
  select.innerHTML = '<option value="all">All categories</option>' +
    used.map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`).join("");
  select.value = used.includes(keep) ? keep : "all";
  state.category = select.value;
}

function subscriptionCard(sub) {
  const today = todayISO();
  const zombie = isZombie(sub, today);
  const renewalIn = daysSince(today, sub.nextRenewal);
  const renewalText = renewalIn === null ? "renewal date unknown"
    : renewalIn < 0 ? `renewed ${-renewalIn} days ago`
    : renewalIn === 0 ? "renews today"
    : `renews in ${renewalIn} days`;
  const lastUsedDays = sub.lastUsed ? daysSince(sub.lastUsed, today) : null;
  const lastUsedText = lastUsedDays === null ? "never marked as used"
    : lastUsedDays === 0 ? "last used today"
    : lastUsedDays === 1 ? "last used yesterday"
    : `last used ${lastUsedDays} days ago`;
  const zombieBadge = zombie ? '<span class="badge badge-zombie">Zombie</span>' : "";
  const usedButton = zombie ? `<button type="button" data-action="used" data-id="${sub.id}">Used today</button>` : "";
  return `<article class="card${zombie ? " zombie" : ""}">
    <div class="card-top"><h3 class="card-name">${escapeHtml(sub.name)}</h3><span class="badge badge-category">${escapeHtml(sub.category)}</span></div>
    <p class="card-cost">${formatMoney(sub.cost, sub.currency)} <span>/ ${sub.cycle} &middot; ${formatMoney(monthlyCost(sub), sub.currency)}/mo</span></p>
    <p class="card-meta">${renewalText} &middot; ${lastUsedText}</p>
    ${zombieBadge}
    ${sub.notes ? `<p class="card-notes">${escapeHtml(sub.notes)}</p>` : ""}
    <div class="card-actions">
      ${usedButton}
      <button type="button" data-action="edit" data-id="${sub.id}">Edit</button>
      <button type="button" data-action="bury" data-id="${sub.id}">Bury</button>
      <button type="button" data-action="delete" data-id="${sub.id}">Delete</button>
    </div>
  </article>`;
}

function tombstoneCard(buried) {
  return `<article class="tombstone">
    <p class="rip">R.I.P.</p>
    <h3>${escapeHtml(buried.name)}</h3>
    <p class="rip">${buried.createdAt} &ndash; ${buried.buriedOn}</p>
    <p class="epitaph">${escapeHtml(buried.epitaph)}</p>
    <p class="tomb-cost">Saved ${formatMoney(monthlyCost(buried), buried.currency)} / month</p>
    <div class="card-actions">
      <button type="button" data-action="resurrect" data-id="${buried.id}">Resurrect</button>
    </div>
  </article>`;
}

function renderList() {
  const today = todayISO();
  const list = $("list");
  const summary = $("listSummary");
  const empty = $("emptyState");

  if (state.view === "graveyard") {
    const buried = store.state.buried;
    const saved = totalsByCurrency(buried);
    summary.textContent = buried.length === 0
      ? "The graveyard is empty. Nothing buried yet."
      : `${buried.length} buried, saving ${moneyLine(saved)} every month.`;
    list.innerHTML = buried.map(tombstoneCard).join("");
    empty.hidden = buried.length > 0;
    return;
  }

  let subs = store.state.subscriptions;
  if (state.view === "zombies") subs = subs.filter((sub) => isZombie(sub, today));
  subs = filterSubscriptions(subs, { query: state.query, category: state.category });
  subs = sortSubscriptions(subs, sortByValue());
  const zombies = store.state.subscriptions.filter((sub) => isZombie(sub, today)).length;
  summary.textContent = state.view === "zombies"
    ? `${subs.length} zombie${subs.length === 1 ? "" : "s"} draining money while unused.`
    : `${subs.length} subscription${subs.length === 1 ? "" : "s"} shown (${zombies} zombie${zombies === 1 ? "" : "s"} in total).`;
  list.innerHTML = subs.map(subscriptionCard).join("");
  empty.hidden = subs.length > 0 || store.state.subscriptions.length > 0;
}

function sortByValue() {
  return state.sortBy;
}

function renderAll() {
  categoryOptions();
  renderDashboard();
  renderChart();
  renderRenewals();
  renderList();
}

function openForm(sub = null) {
  state.editingId = sub ? sub.id : null;
  $("formTitle").textContent = sub ? "Edit subscription" : "Add subscription";
  $("formError").hidden = true;
  $("fieldName").value = sub ? sub.name : "";
  $("fieldCost").value = sub ? sub.cost : "";
  $("fieldCurrency").value = sub ? sub.currency : "USD";
  $("fieldCycle").value = sub ? sub.cycle : "monthly";
  $("fieldRenewal").value = sub ? sub.nextRenewal : "";
  $("fieldLastUsed").value = sub ? sub.lastUsed : "";
  $("fieldCategory").value = sub ? sub.category : "";
  $("fieldNotes").value = sub ? sub.notes : "";
  $("formOverlay").hidden = false;
  $("fieldName").focus();
}

function closeForm() {
  $("formOverlay").hidden = true;
}

function formInput() {
  return {
    name: $("fieldName").value.trim(),
    cost: $("fieldCost").value,
    currency: $("fieldCurrency").value,
    cycle: $("fieldCycle").value,
    nextRenewal: $("fieldRenewal").value,
    lastUsed: $("fieldLastUsed").value,
    category: $("fieldCategory").value.trim(),
    notes: $("fieldNotes").value.trim(),
  };
}

function openBury(id) {
  const sub = store.state.subscriptions.find((item) => item.id === id);
  if (!sub) return;
  state.buryId = id;
  $("buryName").textContent = `${sub.name} (${formatMoney(monthlyCost(sub), sub.currency)} / month)`;
  $("fieldEpitaph").value = defaultEpitaph(sub);
  $("buryOverlay").hidden = false;
  $("fieldEpitaph").focus();
}

function closeBury() {
  $("buryOverlay").hidden = true;
  state.buryId = null;
}

function openResurrect(id) {
  const buried = store.state.buried.find((item) => item.id === id);
  if (!buried) return;
  state.resurrectId = id;
  $("resurrectName").textContent = buried.name;
  $("resurrectError").hidden = true;
  const next = new Date();
  next.setDate(next.getDate() + 30);
  $("fieldResurrectRenewal").value = next.toISOString().slice(0, 10);
  $("resurrectOverlay").hidden = false;
}

function closeResurrect() {
  $("resurrectOverlay").hidden = true;
  state.resurrectId = null;
}

function init() {
  $("categoryList").innerHTML = CATEGORIES.map((cat) => `<option value="${cat}">`).join("");

  document.querySelectorAll(".view-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".view-btn").forEach((item) => {
        item.classList.remove("active");
        item.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.view = btn.dataset.view;
      renderList();
    });
  });

  $("searchInput").addEventListener("input", (event) => {
    state.query = event.target.value;
    renderList();
  });
  $("categoryFilter").addEventListener("change", (event) => {
    state.category = event.target.value;
    renderList();
  });
  $("sortSelect").addEventListener("change", (event) => {
    state.sortBy = event.target.value;
    renderList();
  });

  $("addBtn").addEventListener("click", () => openForm());
  $("formCancel").addEventListener("click", closeForm);
  $("formOverlay").addEventListener("click", (event) => {
    if (event.target === $("formOverlay")) closeForm();
  });

  $("subForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = formInput();
    const errors = validateSubscription(input);
    if (errors.length > 0) {
      const errorEl = $("formError");
      errorEl.textContent = errors.join(" ");
      errorEl.hidden = false;
      return;
    }
    const result = state.editingId
      ? store.update(state.editingId, input)
      : store.add(input);
    if (!result.ok) {
      const errorEl = $("formError");
      errorEl.textContent = result.errors.join(" ");
      errorEl.hidden = false;
      return;
    }
    closeForm();
    renderAll();
    toast(state.editingId ? "Subscription updated." : "Subscription added.");
  });

  $("list").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "edit") {
      const sub = store.state.subscriptions.find((item) => item.id === id);
      if (sub) openForm(sub);
    } else if (action === "bury") {
      openBury(id);
    } else if (action === "delete") {
      const sub = store.state.subscriptions.find((item) => item.id === id);
      if (sub && window.confirm(`Delete ${sub.name} for good? This is not a burial. The record is gone.`)) {
        store.remove(id);
        renderAll();
        toast("Subscription deleted.");
      }
    } else if (action === "used") {
      store.markUsedToday(id);
      renderAll();
      toast("Marked as used today. Zombie cured.");
    } else if (action === "resurrect") {
      openResurrect(id);
    }
  });

  $("buryCancel").addEventListener("click", closeBury);
  $("buryOverlay").addEventListener("click", (event) => {
    if (event.target === $("buryOverlay")) closeBury();
  });
  $("buryForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = store.bury(state.buryId, $("fieldEpitaph").value);
    if (!result.ok) {
      toast(result.errors.join(" "), true);
      return;
    }
    closeBury();
    renderAll();
    toast(`${result.buried.name} is buried. ${formatMoney(monthlyCost(result.buried), result.buried.currency)} a month saved.`);
  });

  $("resurrectCancel").addEventListener("click", closeResurrect);
  $("resurrectOverlay").addEventListener("click", (event) => {
    if (event.target === $("resurrectOverlay")) closeResurrect();
  });
  $("resurrectForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = store.resurrect(state.resurrectId, $("fieldResurrectRenewal").value);
    if (!result.ok) {
      const errorEl = $("resurrectError");
      errorEl.textContent = result.errors.join(" ");
      errorEl.hidden = false;
      return;
    }
    closeResurrect();
    renderAll();
    toast(`${result.sub.name} lives again.`);
  });

  $("demoBtn").addEventListener("click", loadDemo);
  $("emptyDemoBtn").addEventListener("click", loadDemo);

  $("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(store.state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `subcrypt-backup-${todayISO()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast("Backup downloaded.");
  });

  $("importBtn").addEventListener("click", () => $("importFile").click());
  $("importFile").addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = store.importData(String(reader.result || ""));
      if (!result.ok) {
        toast(result.error, true);
      } else {
        renderAll();
        toast("Backup imported.");
      }
      event.target.value = "";
    };
    reader.readAsText(file);
  });

  $("clearBtn").addEventListener("click", () => {
    if (window.confirm("Clear every subscription and every buried record? Export first if you want a backup.")) {
      store.clear();
      renderAll();
      toast("Everything cleared.");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeForm();
      closeBury();
      closeResurrect();
    }
  });

  renderAll();
}

function loadDemo() {
  if (store.state.subscriptions.length > 0 && !window.confirm("Replace your current list with the demo data?")) return;
  store.loadDemo();
  renderAll();
  toast("Demo data loaded. Two zombies are waiting for you.");
}

init();
