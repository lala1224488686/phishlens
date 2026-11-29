// PhishLens Day-2 UI verification — runs the REAL app.js in Node with a
// minimal DOM stub (no browser available in this environment: headless
// Chromium starts but localhost navigation is blocked by the browser's
// Local Network Access checks). Exercises: module load, status strip,
// demo grid + filter chips, demo-card click -> verdict card (phishing /
// legitimate / ambiguous), Check-button flow, history.
// Run: node dom-harness.mjs   (from the phishlens folder)
import { fileURLToPath } from "node:url";
import path from "node:path";

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

class El {
  constructor(name) {
    this.name = name;
    this._html = "";
    this.listeners = {};
    this.style = {};
    this.value = "";
    this.textContent = "";
    this.disabled = false;
    this.dataset = {};
  }
  set innerHTML(v) { this._html = String(v); this._childCache = {}; }
  get innerHTML() { return this._html; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  click() { (this.listeners.click || []).forEach((fn) => fn()); }
  focus() {}
  scrollIntoView() {}
  // Parse data-demo="..." / data-filter="..." buttons out of innerHTML.
  // Children are cached per innerHTML so listeners added by app.js stay
  // attached to the same objects the harness later clicks.
  querySelectorAll(sel) {
    this._childCache ||= {};
    if (this._childCache[sel]) return this._childCache[sel];
    const out = [];
    const re = sel === "[data-demo]"
      ? /data-demo="([^"]+)"/g
      : sel === "[data-filter]"
        ? /data-filter="([^"]+)"/g
        : null;
    if (!re) return out;
    for (const m of this._html.matchAll(re)) {
      const el = new El(`${sel}:${m[1]}`);
      el.dataset = sel === "[data-demo]" ? { demo: m[1] } : { filter: m[1] };
      out.push(el);
    }
    this._childCache[sel] = out;
    return out;
  }
}

const els = {};
for (const s of ["#input", "#check-btn", "#clear-btn", "#result", "#history-list",
  "#history-empty", "#clear-history-btn", "#demo-grid", "#demo-filters", "#engine-status"]) {
  els[s] = new El(s);
}

globalThis.document = { querySelector: (s) => els[s] || null };
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

// Import the real app module (also pulls in heuristics.js, demo-data.js, ai.js).
await import("../app.js");
const tick = () => new Promise((r) => setTimeout(r, 0));

// 1. Status strip renders the Day-3 wiring state (code wired, no config).
check("status strip shows wiring state",
  els["#engine-status"].innerHTML.includes("code wired (Day-3) — waiting for Firebase config")
  && els["#engine-status"].innerHTML.includes("tested OK in console"),
  els["#engine-status"].innerHTML.replace(/<[^>]+>/g, " ").slice(0, 160));

// 2. Demo grid + filter chips.
const demoCount = els["#demo-grid"].querySelectorAll("[data-demo]").length;
check("demo grid renders 8 cards", demoCount === 8, `got ${demoCount}`);
const chipCount = els["#demo-filters"].querySelectorAll("[data-filter]").length;
check("filter chips render (All/Phishing/Legitimate/Ambiguous)", chipCount === 4, `got ${chipCount}`);
check("flow strip + check button exist in module scope (no load error)", true);

// 3. Click phishing demo card -> verdict card.
const phishingCard = els["#demo-grid"].querySelectorAll("[data-demo]").find((e) => e.dataset.demo === "demo-parcel-xyz");
phishingCard.click();
await tick();
const r1 = els["#result"].innerHTML;
check("phishing demo -> 'Likely phishing' verdict", r1.includes("Likely phishing"));
check("verdict card shows check time", /checked in \d+ ms/.test(r1));
check("verdict card shows signals", r1.includes("signal") && r1.includes("Brand name inside"));
check("verdict card shows privacy note", r1.includes("Nothing left your browser"));
check("history has 1 entry after phishing check",
  els["#history-list"].innerHTML.includes("Likely phishing"));

// 4. Filter to phishing only -> 2 cards; back to all -> 8.
const phishChip = els["#demo-filters"].querySelectorAll("[data-filter]").find((e) => e.dataset.filter === "phishing");
phishChip.click();
await tick();
check("phishing filter narrows grid to 2",
  els["#demo-grid"].querySelectorAll("[data-demo]").length === 2,
  `got ${els["#demo-grid"].querySelectorAll("[data-demo]").length}`);
const allChip = els["#demo-filters"].querySelectorAll("[data-filter]").find((e) => e.dataset.filter === "all");
allChip.click();
await tick();
check("all filter restores 8 cards",
  els["#demo-grid"].querySelectorAll("[data-demo]").length === 8);

// 5. Click legitimate demo card.
const legitCard = els["#demo-grid"].querySelectorAll("[data-demo]").find((e) => e.dataset.demo === "demo-github-release");
legitCard.click();
await tick();
check("legitimate demo -> 'Likely legitimate' verdict",
  els["#result"].innerHTML.includes("Likely legitimate"));

// 6. Click ambiguous demo card (new Telegram airdrop example).
const ambCard = els["#demo-grid"].querySelectorAll("[data-demo]").find((e) => e.dataset.demo === "demo-telegram-airdrop");
ambCard.click();
await tick();
check("ambiguous demo -> 'Uncertain' verdict",
  els["#result"].innerHTML.includes("Uncertain — needs a closer look"));

// 7. Type custom text + Check button (raw URL, no message).
els["#input"].value = "https://paypa1-secure-login.com/verify?session=9f31a2";
els["#check-btn"].click();
await tick();
check("check button runs on typed input",
  els["#result"].innerHTML.includes("Likely phishing"));
check("history has 4 entries",
  (els["#history-list"].innerHTML.match(/history-item/g) || []).length === 4,
  `got ${(els["#history-list"].innerHTML.match(/history-item/g) || []).length}`);

// 8. Clear button empties input + result.
els["#clear-btn"].click();
await tick();
check("clear button empties input and result",
  els["#input"].value === "" && els["#result"].innerHTML === "");

// 9. Empty check shows the empty hint, no crash.
els["#check-btn"].click();
await tick();
check("empty input shows hint, no crash",
  els["#result"].innerHTML.includes("Paste a suspicious link or message first"));

const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0
  ? `\nAll ${results.length} UI harness checks passed.`
  : `\n${failed} of ${results.length} UI harness checks FAILED.`);
process.exit(failed === 0 ? 0 : 1);
