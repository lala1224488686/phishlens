/**
 * PhishLens — UI wiring (app.js)
 * Flow today: paste text → local heuristic stand-in (heuristics.js) →
 * verdict card + signals + advice + history.
 * Flow after the Quota account lands: ai.js nanoVerdict() first, then
 * cloudVerdict() when ambiguous — the branch is already written below
 * and activates automatically once isAIConfigured() becomes true.
 */
import { heuristicCheck, VERDICT_LABELS } from "./heuristics.js";
import { DEMO_EXAMPLES } from "./demo-data.js";
import { getEngineStatus, isAIConfigured, ensureAI, nanoVerdict, cloudVerdict } from "./ai.js";

const $ = (sel) => document.querySelector(sel);

const inputEl = $("#input");
const checkBtn = $("#check-btn");
const clearBtn = $("#clear-btn");
const resultEl = $("#result");
const historyEl = $("#history-list");
const historyEmptyEl = $("#history-empty");
const clearHistoryBtn = $("#clear-history-btn");
const demoGridEl = $("#demo-grid");
const demoFiltersEl = $("#demo-filters");
const statusStripEl = $("#engine-status");

const HISTORY_KEY = "phishlens-history-v1";
const MAX_HISTORY = 20;

const ADVICE = {
  phishing: [
    "Do not click the link, and do not reply to the message.",
    "Do not enter any password, code, or payment details on the linked page.",
    "If it claims to be from a service you use, open that service's official app or type its real address yourself — never via this link.",
    "Report it: forward the message to your carrier's spam number (e.g. 7726) or the service's phishing report address.",
  ],
  uncertain: [
    "Don't click yet. If it claims to be from a real service, go to the service directly (official app or typed address) and check there.",
    "Look for the sender's real address/domain — a genuine notice matches the official domain exactly.",
    "If you were expecting a parcel or payment, check the tracking in the official app, not through this link.",
  ],
  legitimate: [
    "Nothing here looks like phishing — but stay alert: a legitimate-looking message can still be spoofed.",
    "If the message ever asks for a password or payment, stop and verify through the official app instead.",
  ],
};

function verdictClass(v) {
  return v === "phishing" ? "bad" : v === "uncertain" ? "warn" : "good";
}

function engineLabel(engine) {
  if (engine === "local-heuristic") return "Local heuristic — stand-in until Gemini Nano + cloud Gemini are wired in";
  if (engine === "gemini-nano") return "Gemini Nano (on-device) — private, instant, free";
  if (engine === "cloud-gemini") return "Cloud Gemini (Firebase AI Logic) — full evidence";
  return engine;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function renderStatusStrip() {
  const s = getEngineStatus();
  statusStripEl.innerHTML = `
    <span class="status-item"><span class="dot ok"></span> Local check: ${escapeHtml(s.local)}</span>
    <span class="status-item"><span class="dot ${s.configured ? "ok" : "pending"}"></span> Gemini Nano: ${escapeHtml(s.nano)}</span>
    <span class="status-item"><span class="dot ${s.configured ? "ok" : "pending"}"></span> Cloud Gemini: ${escapeHtml(s.cloud)}</span>`;
}

function renderResult(r, input, ms) {
  const cls = verdictClass(r.verdict);
  const signalsHtml = r.signals.length
    ? r.signals.map((s) => `
        <li class="signal sev-${s.severity}">
          <span class="signal-tag">${s.severity}</span>
          <div><strong>${escapeHtml(s.label)}</strong><p>${escapeHtml(s.detail)}</p></div>
        </li>`).join("")
    : `<li class="signal"><div><strong>No specific signals found</strong><p>Nothing in the text or links matched known phishing patterns.</p></div></li>`;

  const nanoFirstHtml = r.nanoFirst ? `
        <p class="nano-first">First verdict (Gemini Nano, on-device): ${VERDICT_LABELS[r.nanoFirst.verdict]} · ${r.nanoFirst.confidence}% — uncertain, so it was sent to cloud Gemini for full evidence.</p>` : "";
  const privacyHtml = r.engine === "local-heuristic"
    ? `<p class="privacy-note">Nothing left your browser — this verdict ran entirely on your device.</p>`
    : r.engine === "gemini-nano"
      ? `<p class="privacy-note">On-device verdict — the text never left your browser.</p>`
      : `<p class="privacy-note">Cloud review — only this text was sent to cloud Gemini, because the on-device verdict was uncertain.</p>`;

  resultEl.innerHTML = `
    <article class="verdict-card ${cls}">
      <div class="verdict-head">
        <div>
          <p class="verdict-kicker">Verdict</p>
          <h2>${VERDICT_LABELS[r.verdict]}</h2>
          <p class="engine-note">${escapeHtml(engineLabel(r.engine))}${typeof ms === "number" ? ` · checked in ${ms} ms` : ""}</p>
          ${nanoFirstHtml}
        </div>
        <div class="confidence">
          <span class="confidence-num">${r.confidence}%</span>
          <span class="confidence-label">confidence</span>
        </div>
      </div>
      <div class="verdict-body">
        <h3>Why — signals found (${r.signals.length})</h3>
        <ul class="signals">${signalsHtml}</ul>
        <h3>What to do</h3>
        <ul class="advice">${ADVICE[r.verdict].map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>
        ${privacyHtml}
        ${r.engine === "local-heuristic" ? `<p class="standin-note">This is the local stand-in verdict. Gemini Nano gives the first verdict on-device and cloud Gemini reviews ambiguous cases with full evidence once the code wiring lands.</p>` : ""}
      </div>
    </article>`;
  resultEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  saveToHistory({ input: input.slice(0, 200), verdict: r.verdict, confidence: r.confidence, engine: r.engine, at: new Date().toISOString() });
  renderHistory();
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); }
  catch { return []; }
}

function saveToHistory(entry) {
  const h = loadHistory();
  h.unshift(entry);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, MAX_HISTORY)));
}

function renderHistory() {
  const h = loadHistory();
  historyEmptyEl.style.display = h.length ? "none" : "block";
  clearHistoryBtn.style.display = h.length ? "inline-block" : "none";
  historyEl.innerHTML = h.map((e) => `
    <li class="history-item ${verdictClass(e.verdict)}">
      <span class="history-verdict">${VERDICT_LABELS[e.verdict]} · ${e.confidence}%</span>
      <span class="history-text">${escapeHtml(e.input)}</span>
      <span class="history-meta">${new Date(e.at).toLocaleString()} · ${escapeHtml(engineLabel(e.engine))}</span>
    </li>`).join("");
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "phishing", label: "Phishing" },
  { key: "legitimate", label: "Legitimate" },
  { key: "ambiguous", label: "Ambiguous" },
];
let demoFilter = "all";

function renderDemoFilters() {
  const counts = { all: DEMO_EXAMPLES.length };
  for (const d of DEMO_EXAMPLES) counts[d.category] = (counts[d.category] || 0) + 1;
  demoFiltersEl.innerHTML = FILTERS.map((f) => `
    <button type="button" class="filter-chip${demoFilter === f.key ? " active" : ""}" data-filter="${f.key}">${f.label} (${counts[f.key] || 0})</button>`).join("");
  demoFiltersEl.querySelectorAll("[data-filter]").forEach((el) => {
    el.addEventListener("click", () => {
      demoFilter = el.dataset.filter;
      renderDemoFilters();
      renderDemos();
    });
  });
}

function renderDemos() {
  const list = demoFilter === "all" ? DEMO_EXAMPLES : DEMO_EXAMPLES.filter((d) => d.category === demoFilter);
  demoGridEl.innerHTML = list.map((d) => `
    <button class="demo-card cat-${d.category}" data-demo="${d.id}" type="button">
      <span class="demo-tag">${d.category.toUpperCase()} · DEMO</span>
      <span class="demo-title">${escapeHtml(d.title)}</span>
      <span class="demo-text">${escapeHtml(d.text)}</span>
      <span class="demo-why">${escapeHtml(d.why)}</span>
      <span class="demo-cta">Load into checker →</span>
    </button>`).join("");
  demoGridEl.querySelectorAll("[data-demo]").forEach((el) => {
    el.addEventListener("click", () => {
      const d = DEMO_EXAMPLES.find((x) => x.id === el.dataset.demo);
      inputEl.value = d.text;
      inputEl.focus();
      runCheck();
    });
  });
}

async function runCheck() {
  const input = inputEl.value.trim();
  if (!input) {
    resultEl.innerHTML = `<p class="empty-result">Paste a suspicious link or message first.</p>`;
    return;
  }
  checkBtn.disabled = true;
  checkBtn.textContent = "Checking…";
  const startedAt = performance.now();
  try {
    let result;
    // Resolve the Firebase config (paste-at-demo-time or config file
    // outside the repo) and init the SDK if a config is present.
    await ensureAI();
    if (isAIConfigured()) {
      // Real flow (activates once the Quota account is wired in):
      // Nano first; cloud only when ambiguous.
      try {
        result = await nanoVerdict(input);
        if (result.verdict === "uncertain") {
          const cloud = await cloudVerdict(input);
          result = { ...cloud, nanoFirst: result };
        }
      } catch (err) {
        console.warn("AI path failed, falling back to local heuristic:", err);
        result = heuristicCheck(input);
      }
    } else {
      // Day-2 stand-in: local heuristic only, no network, no key.
      result = heuristicCheck(input);
    }
    const ms = Math.max(1, Math.round(performance.now() - startedAt));
    renderResult(result, input, ms);
  } finally {
    checkBtn.disabled = false;
    checkBtn.textContent = "Check";
  }
}

checkBtn.addEventListener("click", runCheck);
clearBtn.addEventListener("click", () => {
  inputEl.value = "";
  resultEl.innerHTML = "";
  inputEl.focus();
});
clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});
inputEl.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") runCheck();
});

renderStatusStrip();
// Resolve the Firebase config in the background (window global or the
// config file outside the repo) and re-render the status strip once the
// AI engines report ready / unconfigured / error.
ensureAI().then(renderStatusStrip).catch(renderStatusStrip);
renderDemoFilters();
renderDemos();
renderHistory();
