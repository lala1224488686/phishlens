// PhishLens Day-3 app-level AI-branch test — the real app.js with a Firebase
// config PRESENT (via window.__PHISHLENS_CONFIG__) but the Firebase SDK
// unreachable (Node cannot import https: CDN modules, same as a browser
// with no network). Verifies the app.js branch: ensureAI() fails cleanly,
// the status strip says so, and every check falls back to the local
// heuristic instead of hanging or crashing.
// Run: `node test/dom-ai-fallback.mjs` from the phishlens/ folder.
import { fileURLToPath } from "node:url";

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

// Config present (fake values — never a real key), SDK unreachable in Node.
globalThis.window = {
  __PHISHLENS_CONFIG__: {
    apiKey: "AIzaTEST-FAKE-KEY-FOR-TESTS-ONLY",
    authDomain: "test-project.firebaseapp.com",
    projectId: "test-project",
    storageBucket: "test-project.firebasestorage.app",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef1234567890abcdef",
  },
};
const warnings = [];
const origWarn = console.warn;
console.warn = (...args) => { warnings.push(args.map(String).join(" ")); origWarn(...args); };

// Import the real app module (also pulls in ai.js, which will try the CDN
// import and fail in Node — that failure is the point of this test).
await import("../app.js");
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
await tick(100); // let ensureAI() fail + re-render the status strip

// 1. Status strip surfaces the SDK failure instead of pretending ready.
check("config present + SDK dead: status strip says SDK init failed",
  els["#engine-status"].innerHTML.includes("SDK init failed"),
  els["#engine-status"].innerHTML.replace(/<[^>]+>/g, " ").slice(0, 200));

// 2. Checks still work via the heuristic fallback.
const phishingCard = els["#demo-grid"].querySelectorAll("[data-demo]").find((e) => e.dataset.demo === "demo-parcel-xyz");
phishingCard.click();
await tick(50);
check("fallback: phishing demo still -> 'Likely phishing'",
  els["#result"].innerHTML.includes("Likely phishing"));
check("fallback: verdict card still shows the local-check note",
  els["#result"].innerHTML.includes("local on-device check"));

// 3. Ambiguous demo still -> Uncertain (the branch that would call cloud).
const ambCard = els["#demo-grid"].querySelectorAll("[data-demo]").find((e) => e.dataset.demo === "demo-telegram-airdrop");
ambCard.click();
await tick(50);
check("fallback: ambiguous demo still -> 'Uncertain'",
  els["#result"].innerHTML.includes("Uncertain — needs a closer look"));

// 4. The AI failure was logged (not swallowed silently).
check("fallback: AI path failure logged via console.warn",
  warnings.some((w) => /AI path failed/i.test(w)),
  warnings.join(" | ").slice(0, 160));

// 5. History still accumulates through the fallback path.
check("fallback: history has 2 entries",
  (els["#history-list"].innerHTML.match(/history-item/g) || []).length === 2);

console.warn = origWarn;
const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0
  ? `\nAll ${results.length} AI-fallback UI checks passed.`
  : `\n${failed} of ${results.length} AI-fallback UI checks FAILED.`);
process.exit(failed === 0 ? 0 : 1);
