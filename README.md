# PhishLens

**Paste a suspicious link or message — know before you click.**

PhishLens screens suspicious links and messages for phishing in seconds. Gemini Nano on-device gives an instant, private first verdict for free, and Firebase AI Logic falls back to cloud Gemini only for ambiguous cases, returning the evidence and the exact risky signals. Built for everyday users who get scam messages daily and need an answer before they click.

Built for **#BuildHybridAI 2026** (Google / Firebase, on Devpost) — target prize: **Best Web/Chrome App ($3,000)**. Platform: **Web/Chrome only**. Submission deadline: **2026-12-01 06:00 CST**.

- Devpost project (DRAFT): https://devpost.com/software/phishlens-sp3zoq
- Live demo (GitHub Pages): https://lala1224488686.github.io/phishlens/
- Quota application: submitted 2026-11-24 14:17; account email arrived 2026-11-27 13:23; console wiring done same day (see table below).

## How to run

No build step, no dependencies, no server-side code. Serve the folder statically:

```bash
cd phishlens
python3 -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser (ES modules + `localStorage` history work from `file://` in most browsers, but serving over HTTP is recommended).

## How to run the wired demo (Nano + cloud, Day-3)

The Firebase web config is **never stored in this repo** (see `ai.js` header).
Load it at demo time by either path:

```js
// 1. Paste-at-demo-time — DevTools console, before clicking Check:
window.__PHISHLENS_CONFIG__ = { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId };
// (copy the values from Firebase console > Project settings > Your apps > PhishLens)
```

```bash
# 2. Config file outside the repo — put the real config in
#    phishlens-config.json NEXT TO (not inside) the phishlens/ folder,
#    serve the parent folder, and open the app under it:
cd ..            # the folder that contains phishlens/
python3 -m http.server 8123
# open http://127.0.0.1:8123/phishlens/
```

A file whose `apiKey` starts with `STUB-` is detected and ignored on purpose.
Once a real config is loaded the status strip flips to "ready (Gemini Nano)"
and checks go Nano-first, cloud-only-when-ambiguous; if the AI path fails
(bad key, no network, App Check not set up — AI Logic enforces App Check,
localhost needs the debug token registered in the console), the app falls
back to the local heuristic and says so in the console.

## What it does today (Day 3, 2026-11-29)

- **Checker UI** — paste box, Check button (Ctrl/⌘+Enter works), verdict card with verdict + confidence + signal list + what-to-do advice. The card now shows **how long the check took** and **which engine answered**, plus a privacy line ("Nothing left your browser" for on-device verdicts).
- **Hybrid wiring (Day-3)** — `ai.js` now loads the Firebase config at runtime from outside the repo (paste-at-demo-time `window.__PHISHLENS_CONFIG__` or `../phishlens-config.json`), dynamically imports the Firebase AI Logic SDK v13 from the CDN, and creates the two real models: `PREFER_ON_DEVICE` (Nano first, cloud fallback) and `ONLY_IN_CLOUD` (review when Nano says "uncertain"), both with the structured JSON verdict schema (`Schema.enumString` — corrected from the Day-1 notes' `Schema.enum`, which does not exist in the Web SDK). `nanoVerdict()` / `cloudVerdict()` are real SDK calls; the app activates them automatically once a config is present and falls back to the heuristic on any AI failure. Verified with a fake SDK in `test/ai-wiring.mjs` (36 checks) — the live path still needs the real config + a real Chrome render (see INTEGRATION-NOTES.md Day-3 log).
- **Three-step flow strip** — Paste → **On-device first verdict (fast · private · free)** → Cloud review only when uncertain — so the hybrid selling point is visible before the first check. The verdict card also shows the Nano first verdict whenever a cloud review follows it.
- **Local heuristic pre-screener** (`heuristics.js`) — fully offline, no network, no API key: URL parsing, lookalike-domain / typosquat checks (digit swaps, edit distance, brand-in-domain), suspicious TLDs, URL shorteners, IP hosts, `@` tricks, deep subdomains, urgency / prize / parcel / credential language. Returns a provisional verdict + signal list, so the app already works end-to-end. Clearly marked in code and UI as the **stand-in** until Gemini Nano + cloud Gemini wire in.
- **8 demo examples** (`demo-data.js`) — 2 phishing, 3 legitimate, 3 ambiguous; clearly labelled DEMO in the UI and code; each one clickable to load into the checker, with **category filter chips** (All / Phishing / Legitimate / Ambiguous). Built from documented public phishing patterns and real site types (DHL parcel-fee SMS scams, PayPal typosquat emails, Telegram airdrop bots, survey gift-card lures; github.com, amazon.com, forms.gle) — no real person's message copied, no invented brand event claimed.
- **History** — last 20 checks stored in `localStorage` only (never leaves the browser), with a clear button.
- **Engine status strip** — shows which engines are live: local stand-in active; Gemini Nano + cloud Gemini "enabled in console — code wiring pending" (see below).

## Architecture

```
index.html      — page shell, loads app.js as an ES module
styles.css      — all styling, no external dependencies
app.js          — UI wiring; runs the check, renders verdict + history
heuristics.js   — local heuristic pre-screener (stand-in engine; also the
                  offline fallback after AI wiring). Runs in Node too.
demo-data.js    — 8 labelled DEMO examples
ai.js           — THE integration point. Exports:
                    · firebaseConfig        (filled at runtime from outside the repo — never committed)
                    · resolveConfig()       (window.__PHISHLENS_CONFIG__ → ../phishlens-config.json; STUB- ignored)
                    · ensureAI()            (dynamic CDN import of the Firebase SDK + model init)
                    · isAIConfigured()      (true once a real config is loaded)
                    · getEngineStatus()     (drives the UI status strip)
                    · nanoVerdict(input)    (real: PREFER_ON_DEVICE model + initializeDeviceModel on the Check click)
                    · cloudVerdict(input)   (real: ONLY_IN_CLOUD model, called only when Nano says "uncertain")
                    · verdictSchema         (built from the SDK's Schema: object + enumString + number + array)
                  app.js already branches on isAIConfigured(): once config is
                  loaded, checks go Nano-first, cloud-only-when-ambiguous,
                  and fall back to the heuristic on any AI failure.
```

**Intended flow (after wiring):** paste → `nanoVerdict()` (instant, private, free) → if "uncertain", `cloudVerdict()` (full evidence + exact risky signals) → verdict card. The local heuristic stays as a cross-check.

## What's done vs what waits for the Quota account

| Item | Status |
|---|---|
| Static app skeleton + UI | ✅ Done (this folder) |
| Local heuristic pre-screener | ✅ Done — app works end-to-end today |
| 8 demo examples | ✅ Done |
| History (localStorage) | ✅ Done |
| Firebase AI Logic research | ✅ Done — see `INTEGRATION-NOTES.md` (doc URLs + exact steps) |
| `ai.js` stubs with exact SDK call shapes | ✅ Done |
| Firebase project + `firebaseConfig` | ✅ **Console done 2026-11-27** — organizer project "Firebase AI Logic 3-3281" (ID `fb-ailogic26vrt-3281`), PhishLens web app registered, Firebase AI Logic (Gemini Developer API) enabled, Gemini tested OK in console, $0 spent. Quota/expiry unverified (billing page not viewable). **Code wiring done Day-3** — the web API key is deliberately NOT stored in this repo (see "How to run the wired demo" above) |
| Firebase SDK import + `initAI()` | ✅ **Done Day-3** — dynamic CDN import (firebase v13.0.0), `PREFER_ON_DEVICE` + `ONLY_IN_CLOUD` models, structured JSON verdict schema |
| Fill `nanoVerdict()` / `cloudVerdict()` | ✅ **Done Day-3** — real SDK calls, verified against a fake SDK in `test/ai-wiring.mjs` (36 checks); live run still needs the real config + real Chrome (Day-4) |
| Verify Nano in Chrome ≥ 139 (Prompt API flag) + first real end-to-end check | ⏳ **Blocked on this VM** — sandboxed Chrome cannot reach a local server (see INTEGRATION-NOTES.md Day-3 log); needs a real machine / the main agent's browser (Day-4) |
| GitHub repo | ✅ **Done Day-3** — https://github.com/lala1224488686/phishlens (public, Apache 2.0) |
| Demo video (≤ 3 min) + Devpost submission | ⏳ Day-4 (2026-11-30), deadline 2026-12-01 06:00 CST — video limit is **3 min** (official FAQ, verified Day-3; the old "≤ 5 min" was wrong). Script + shot list ready in `DEMO-VIDEO.md`; submission text ready in `DEVPOST.md` |

## Self-check (Day 3)

```bash
node test/check.mjs          # 8 demo examples through heuristics.js — expect 8/8
node test/dom-harness.mjs    # real app.js with a DOM stub — expect 17/17
node test/ai-wiring.mjs      # config-present vs config-absent + fake SDK — expect 36/36
node test/dom-ai-fallback.mjs # real app.js with config present but SDK dead — expect 6/6
node test/browser-check.mjs  # real sandboxed Chrome via CDP pipe — SKIPS on this VM
                             # (sandbox cannot reach the local server; see INTEGRATION-NOTES.md Day-3)
```

Expected: demo 1–2 → `phishing`, 3–5 → `legitimate`, 6–8 → `uncertain`. The scripts exit non-zero if any check fails.

## Privacy

Today, nothing you paste leaves your browser — the stand-in runs locally and history is `localStorage`-only. After AI wiring, on-device Nano verdicts stay on-device by design; only ambiguous cases are sent to cloud Gemini, and the app will say so on the verdict card.
