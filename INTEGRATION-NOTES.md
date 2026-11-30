# PhishLens — Firebase AI Logic Integration Notes

Researched 2026-11-27 from official docs. **Nothing here is invented — every step below is from the Firebase / Chrome official documentation.** Steps that need the BuildHybridAI Quota account are marked **[needs Quota account]**.

## Official sources (read 2026-11-27)

| Doc | URL |
|---|---|
| Hybrid quickstart (Web) — the main guide | https://firebase.google.com/docs/ai-logic/hybrid/web/get-started |
| Hybrid configuration options (modes, `inCloudParams`, `inferenceSource`) | https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options |
| Structured output (JSON / enums) | https://firebase.google.com/docs/ai-logic/generate-structured-output |
| Firebase blog: introducing hybrid on-device inference | https://firebase.blog/posts/2025/06/hybrid-inference-firebase-ai-logic |
| Firebase blog: understanding hybrid inference | https://firebase.blog/posts/2025/10/understand-ai-logic-hybrid-inference |
| Chrome docs: hybrid AI prompting with Firebase AI Logic | https://developer.chrome.com/docs/ai/firebase-ai-logic |

## What the SDK is

- **Package:** `firebase` (npm). AI Logic lives in the `firebase/ai` import path.
- **Minimum versions:** Firebase AI Logic JS SDK **v12.5.0+** for hybrid inference; Chrome on Desktop **v139+** for on-device inference.
- **On-device model:** Gemini Nano via Chrome's built-in Prompt API. **Web apps on Chrome Desktop only.**
- **Cloud model:** Gemini via your chosen provider — **Gemini Developer API** (recommended to start, no cost to get going) or Vertex AI / Agent Platform Gemini API (needs billing).
- **On-device limits (important for prompts):** single-turn text generation only (**no chat**); text-only or text+image (JPEG/PNG) input; structured output (JSON/enums) supported. Keep Nano prompts short — its context window is small (~9k tokens shared by prompt + output).

## Exact integration steps

### Step 0 — Chrome setup (local dev machine)
1. Use Chrome v139 or higher (`chrome://settings/help`).
2. Enable flag `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` → **Enabled**, restart Chrome.
3. (Optional) Pre-download Nano: DevTools console → `await LanguageModel.availability()` should print `available` / `downloading` / `downloadable`; if `downloadable`, run `await LanguageModel.create()` (with a `monitor` callback for download progress). If you skip this, the first inference starts the download in the background.

### Step 1 — Firebase project **[needs Quota account]**
1. Sign in to the Firebase console and select/create the project (the Quota account email should say which project, or create a new one — **do not set up Google Analytics**, it is not needed for AI Logic).
2. Console → **AI Services > AI Logic** → **Get started** — guided workflow sets up the required APIs and resources.
3. When asked for a "Gemini API provider", pick **Gemini Developer API** (quick, no cost to start). Vertex AI can be added later (needs billing).
4. The workflow **automatically enforces Firebase App Check for AI Logic** — this protects the Gemini API from direct client-side abuse. That means local dev needs the App Check debug provider (Step 3 below).

### Step 2 — Add the SDK
```bash
npm install firebase
```
PhishLens currently has **no build step** (plain static files). Two options when wiring in:
- **Option A (recommended for the demo):** keep static files and load Firebase from the CDN with an import map in `index.html` (e.g. `firebase/app` and `firebase/ai` from `https://www.gstatic.com/firebasejs/<version>/...`). No bundler needed.
- **Option B:** `npm install firebase` + a tiny bundler (Vite) — only if the demo grows beyond static files.

### Step 3 — App Check debug provider (localhost only)
1. In the debug build, before `initializeAppCheck`, set `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true`.
2. Load the app locally, open DevTools console, copy the printed debug token (`AppCheck debug token: "…"`).
3. Console → **Security > App Check > Apps** → your app → **Manage debug tokens** → register the token.
4. For the deployed demo, switch to a real provider (reCAPTCHA Enterprise) — **do not ship the debug token**.

### Step 4 — Initialize + create the hybrid model **[needs Quota account]**
```js
import { initializeApp } from "firebase/app";
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

// TODO: paste the real config from the Firebase console (ai.js: firebaseConfig)
const firebaseApp = initializeApp(firebaseConfig);
const ai = getAI(firebaseApp, { backend: new GoogleAIBackend() });

// PREFER_ON_DEVICE: Nano when available, seamless fallback to cloud Gemini.
const model = getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE });
```
Inference modes: `PREFER_ON_DEVICE` | `ONLY_ON_DEVICE` (throws if Nano unavailable) | `PREFER_IN_CLOUD` | `ONLY_IN_CLOUD` (throws if cloud unavailable). PhishLens uses `PREFER_ON_DEVICE` for the first verdict and `ONLY_IN_CLOUD` for the ambiguous-case review.

### Step 5 — Initialize the on-device model (user-gesture rule)
```js
// MUST be called after/on a user interaction (e.g. the "Check" button click)
// and BEFORE the first generateContent() call.
model.initializeDeviceModel((progress) => {
  console.log(`Download progress: ${Math.round(progress * 10000) / 100}%`);
});
```
This is the one call that triggers the Nano download on first use — wire it to the Check button in `app.js` (already structured for this).

### Step 6 — Send a prompt, read which engine answered
```js
const result = await model.generateContent(prompt);
const text = result.response.text();
// SDK v12.5.0+: tells you which engine actually answered:
console.log(result.response.inferenceSource); // "ON_DEVICE" | "IN_CLOUD"
```
Streaming is also available via `generateContentStream()`.

### Step 7 — Override the cloud fallback model (optional)
Default cloud fallback model is **`gemini-3.5-flash-lite`** (SDK v13.0.0+). To pick another:
```js
const model = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: { model: "gemini-3.5-flash-lite" }, // any supported Gemini model name
});
```
Cloud-only config lives in `inCloudParams` (`model`, `generationConfig`, …); on-device config lives in `onDeviceParams`.

### Step 8 — Structured JSON output (how PhishLens gets a verdict object)
```js
import { Schema } from "firebase/ai";

const verdictSchema = Schema.object({
  properties: {
    verdict: Schema.enum(["phishing", "uncertain", "legitimate"]),
    confidence: Schema.number(),
    signals: Schema.array({ items: Schema.object({
      properties: {
        label: Schema.string(),
        detail: Schema.string(),
        severity: Schema.enum(["high", "medium", "low"]),
      },
    })}),
    advice: Schema.string(),
  },
});

const model = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: verdictSchema,
    },
  },
});

const verdict = JSON.parse((await model.generateContent(prompt)).response.text());
```
Structured output (JSON + enums) is supported **both on-device and in-cloud**.

## How PhishLens maps to this

| PhishLens piece | SDK piece |
|---|---|
| `ai.js` → `firebaseConfig` (empty now) | Step 4 config object from the console **[needs Quota account]** |
| `ai.js` → `nanoVerdict(input)` | Steps 4–6, `PREFER_ON_DEVICE` model + `initializeDeviceModel()` on the Check click |
| `ai.js` → `cloudVerdict(input)` | Steps 4–6, `ONLY_IN_CLOUD` model, called only when Nano says "uncertain" |
| `ai.js` → `verdictSchema` (commented) | Step 8 — same schema both engines |
| `app.js` → `isAIConfigured()` branch | Switches from the local heuristic stand-in to the real flow automatically once config is filled |
| `heuristics.js` | Stays as a cross-check / offline fallback after wiring (it never needs a key) |

## Known gotchas (from the docs)

- **User activation required:** `initializeDeviceModel()` must run after/on a user gesture. Calling it on page load will fail.
- **Single-turn only on-device:** Nano does not do multi-turn chat — PhishLens's one-shot verdict prompt fits this exactly.
- **First-run download:** Nano is not on the machine by default; the first check may take a while while the model downloads. Show progress (the `initializeDeviceModel` callback gives it).
- **App Check is enforced automatically** by the AI Logic setup workflow — localhost needs the debug provider (Step 3), or cloud calls will be rejected.
- **Chrome Desktop only** for on-device; on any other browser the SDK falls back to cloud automatically (`PREFER_ON_DEVICE` handles it).
- **Quota account validity is ~4 days (2026-11-27 → 11-30)** — verify the actual expiry in the Quota email and do the wiring on day 1.

---

## Day-1 console wiring (2026-11-27 14:06, verified live in the browser)

The Quota account email arrived on Kai's phone (QQ mailbox) at 13:23. Login to the Sprint 3 Google account succeeded twice with no SMS verification, from Kai's phone browser (no phone number used).

- **New project creation failed:** the account has no `resourcemanager.projects.create` permission (no organization), and the `phishlens` project ID was already taken.
- **Project in use instead:** the organizer's existing project **"Firebase AI Logic 3-3281"**, Project ID `fb-ailogic26vrt-3281`, project number 66520519598 (the only project under the account).
- **Done in the console:** Firebase added (no Analytics); web app **"PhishLens"** registered; Firebase AI Logic enabled with the **Gemini Developer API** provider; Gemini / Vertex AI tested and returned OK.
- **Spend:** $0 so far. **Quota and expiry NOT verified** (billing page not viewable with this account) — proceed on the emailed ~4-day window (2026-11-27 → 2026-12-01, same day as the submission deadline).
- **Secrets rule:** the Firebase web API key value lives only in the console. It is **never** written into this repo, any file, chat log, or report — `ai.js` keeps `firebaseConfig` empty on purpose. Code wiring (Day-3) must load the config from outside the repo or paste it at demo time, never commit it.

## Day-2 verification log (2026-11-28)

UI + demo data only — no Firebase code wiring, no secrets touched, `agntid-demo/` untouched.

- `node test/check.mjs` — **8/8 PASS** (2 phishing, 3 legitimate, 3 ambiguous, all as expected; exit 0).
- `node --check` on `app.js`, `ai.js`, `heuristics.js`, `demo-data.js` — all clean.
- `node test/dom-harness.mjs` — **17/17 PASS**: runs the real `app.js` in Node with a minimal DOM stub and drives the actual flows — module loads, status strip shows the Day-1 console state, 8 demo cards + 4 filter chips render, phishing demo → "Likely phishing" with "checked in N ms", signals and privacy note, phishing filter narrows the grid to 2, legitimate demo → "Likely legitimate", ambiguous demo → "Uncertain", typed input via the Check button works, history accumulates (4 entries), Clear empties input + result, empty input shows the hint without crashing.
- **NOT verified in a real browser:** the VM's headless Chromium starts, but navigation to `http://localhost:8123` is blocked by the browser's Local Network Access checks (`ERR_BLOCKED_BY_LOCAL_NETWORK_ACCESS_CHECKS` — the page serves fine over HTTP, `curl` returns 200). A real-browser render + click-through still needs doing on Day-3 (Kai's machine or the main agent's browser) before the demo video is recorded. The DOM harness above is the substitute evidence until then — it executes the real `app.js` code paths, but it is not a pixel render.
- **Nano-first / cloud-review display branch** (`app.js`: the `nanoFirst` line and cloud privacy note) is code-reviewed only — it cannot execute without a Firebase config, which is deliberately not stored in the repo. It activates automatically once the Day-3 wiring lands; verify it live then.
- Demo data refreshed: `demo-flash-sale` and `demo-token-listing` (invented domains) replaced with `demo-telegram-airdrop` (Telegram airdrop bot, a widely reported real scam pattern) and `demo-survey-giftcard` (Google Forms gift-card survey, a real dual-use pattern); both verified uncertain (scores 30 / 25) before landing.

---

## Day-4 verification log (2026-11-30, submit day)

### 1. Tests — ALL GREEN (re-run)

- `node test/check.mjs` — **8/8 PASS** (unchanged).
- `node test/dom-harness.mjs` — **17/17 PASS**.
- `node test/ai-wiring.mjs` — **36/36 PASS** (was 35; +1 regression test for
  the Claude-review engine-relabel fix, see §2).
- `node test/dom-ai-fallback.mjs` — **6/6 PASS**.
- `node test/browser-check.mjs` — **SKIPS on this VM** (same sandbox network
  block as Day-3; unchanged).
- GitHub repo in sync: local `main` == `origin/main` (`962bb22` at Day-4
  start), working tree clean. No real keys in the repo (`grep AIza` finds
  only the fake test values).

### 2. Claude review (Kai's rule: ≥ 90 to submit) — 72 → 81, still FAIL

- **First review** (claude-opus-5-5 via Sub2API, 2026-11-30 ~09:00): **72/100** —
  Tech 3/5, Design 4/5, Impact 4/5, Idea 4/5. Full text in
  `CLAUDE-REVIEW-DAY4.md`.
- **Fixes applied from it** (commit `2e52970`): `nanoVerdict()` engine-relabel
  bug fixed (IN_CLOUD → `cloud-gemini`, + regression test); build-diary text
  removed from user-facing copy (index.html how-note + footer, ai.js status
  strings, app.js labels/notes); DEVPOST.md decision block removed from the
  submitted text; **GitHub Pages enabled** — live at
  https://lala1224488686.github.io/phishlens/ (verified HTTP 200).
- **Re-review** (same model, ~09:15): **81/100** — 4/5, 4/5, 4/5, 5/5. All
  remaining fixable items then fixed too: test-count docs 35→36, ai.js/app.js
  file-header diary text rewritten neutrally, DEVPOST.md DRAFT framing
  removed, README repo-row icon fixed, Pages URL added to DEVPOST.md +
  submit packet. Re-review estimates ~91 once the video exists.
- **Two Claude claims checked and rebutted (verified, not assumed):**
  `gemini-3.5-flash-lite` IS the documented default cloud model from SDK
  v13.0.0 (official Firebase config-options doc + v13.0.0 release notes) —
  no change. `systemInstruction` inside `inCloudParams` is NOT documented
  for hybrid mode (only `model` + `generationConfig` are) — skipped, inline
  prompt kept; adding an unverified param could break the live path.
- **Still FAIL: the demo video does not exist and the live Firebase AI Logic
  path has never run in a real browser.** Both need Kai's console step
  (Firebase config + App Check debug token) + a real Chrome on a real
  machine. Do NOT submit before the video is recorded.

### 3. Demo video — NOT recorded (same blocker as Day-3)

This VM cannot record a usable video: sandboxed Chrome cannot reach a local
server and has no network egress. Recording needs Kai's steps in order —
see `DEVPOST-SUBMIT-PACKET.md` §8–§9 (config → debug token → verify live
path → record per `DEMO-VIDEO.md` 2:45 script → YouTube Public → paste link).

### 4. Submission packet — READY TO PASTE, NOT SUBMITTED

`DEVPOST-SUBMIT-PACKET.md` written: title, tagline, description, testing
instructions, Built With, platform, repo, working URL, FAQ key decision
(default: do NOT paste the key), and the exact 8 steps Kai must do to
submit. Submission itself needs Kai's Devpost login (`lala1224488686`) —
no login was attempted from this machine. **Not submitted.**

---

## Day-3 verification log (2026-11-29)

### 1. Code wiring — DONE (the critical piece)

- `ai.js` rewritten: config loads at runtime from OUTSIDE the repo — (1) paste-at-demo-time `window.__PHISHLENS_CONFIG__` (checked lazily on every check, so it can be set in the DevTools console without a reload) or (2) fetch `../phishlens-config.json` (a file next to, not inside, the repo folder; serve the parent folder). A config whose `apiKey` starts with `STUB-` is detected and IGNORED on purpose.
- Firebase SDK v13.0.0 loaded by dynamic `import()` from the CDN (both `firebase-app.js` and `firebase-ai.js` verified HTTP 200 before wiring). Two real models: `PREFER_ON_DEVICE` hybrid (Nano first, cloud fallback) and `ONLY_IN_CLOUD` (review when Nano says "uncertain"), both with the structured JSON verdict schema.
- **CORRECTION to Day-1 notes Step 8 (verified against the official structured-output docs, 2026-11-29):** the Web SDK has NO `Schema.enum()` — enums use `Schema.enumString({ enum: [...] })`. `ai.js` uses `enumString`; the Day-1 Step 8 snippet is wrong and must not be copied. (`Schema.object` / `Schema.array` / `Schema.string` / `Schema.number` confirmed correct.)
- `nanoVerdict()` / `cloudVerdict()` are real SDK calls now (with `initializeDeviceModel()` on the Check click, `inferenceSource` recorded, JSON parse + verdict validation, confidence 0–1 → 0–100 normalization, non-JSON output rejected instead of rendered). `app.js` calls `ensureAI()` at startup and before every check and falls back to the heuristic on any AI failure, logging the reason.
- Stub config for verification: `~/workspace/goals/goal-13/phishlens-config.json` — OUTSIDE the repo, clearly-marked fake values (`STUB-FAKE-API-KEY-DO-NOT-USE`), never committed. Verified: with the stub present the app reports "stub config detected", not "ready".
- **Secrets:** no real Firebase config exists anywhere in this work. The real key was never written into the repo, any file, chat log, or report. `grep -r 'AIza'` over the repo finds only the clearly-fake test values (`AIzaTEST-FAKE-KEY-FOR-TESTS-ONLY` in `test/*.mjs`).

### 2. Tests — ALL GREEN

- `node test/check.mjs` — **8/8 PASS** (unchanged).
- `node test/dom-harness.mjs` — **17/17 PASS** (test 1 expectation updated to the Day-3 status text; count unchanged).
- `node test/ai-wiring.mjs` — **35/35 PASS** (NEW): config-absent vs config-present (window global + fetched file), STUB- detection, incomplete config, SDK load failure, non-JSON output rejection, `initializeDeviceModel` called exactly once, confidence normalization, schema uses `enumString` with the right enum values, cloud model `gemini-3.5-flash-lite`.
- `node test/dom-ai-fallback.mjs` — **6/6 PASS** (NEW): real `app.js` with a config present but the SDK unreachable — status strip says "SDK init failed", phishing/ambiguous demos still resolve via the heuristic fallback, failure logged via `console.warn`, history still accumulates.
- `node test/browser-check.mjs` — new CDP-pipe driver; **SKIPS on this VM** (see §3), exit 0 with the reason printed.

### 3. Real-browser verification — BLOCKED on this VM (all routes tried)

- **Direct Chrome** (`/opt/meta-chromium/chrome`, v157.0.8103.81, ≥139 so Nano-capable): refuses to start — `ERROR:chrome/app/chrome_main_delegate.cc:1283 Hatch WebGL domain policy is required for browser startup`.
- **Wrapper + `--dump-dom` + URL** (`hatch-chromium-sandbox`): `ERROR:chrome/app/chrome_main.cc:204 Multiple targets are not supported in headless mode` — the wrapper appends its own target, so any URL argument makes two targets. (No URL at all → exit 0, empty output.)
- **Wrapper + CDP `--remote-debugging-pipe`** (the wrapper's own hint: `--remote-debugging-port` "cannot reach this Chromium, which has no network"): browser control WORKS — `Target.createTarget`, attach, `Page.navigate`, `Runtime.evaluate` all function. But every navigation fails: `http://127.0.0.1:8123/phishlens/` and `http://localhost:8123/phishlens/` → `ERR_CONNECTION_REFUSED` (the sandboxed Chrome runs in its own network namespace; its loopback is empty, the host's python server is unreachable); host LAN IP `198.19.0.2:8123` → `ERR_INTERNET_DISCONNECTED`; `https://example.com` → `ERR_INTERNET_DISCONNECTED` (no egress proxy socket — the wrapper's proxy bridge has no upstream without `HATCH_CHROMIUM_SANDBOX_PROXY_SOCKET` from a managed browser session); `--proxy-bypass-list=` did not change the loopback outcome; `chrome://version` is blocked by org policy so the wrapper's effective flags could not be inspected.
- **`/etc/opt/chrome/policies/managed/phishlens-lna-test.json` was NOT touched** (left alone per instructions; the queue's "delete after Day-3 browser verification" suggestion is now the main agent's call — the verification is done, blocked as above).
- **Substitute evidence:** the DOM harness (17/17) executes the real `app.js` code paths, the new AI-fallback harness (6/6) executes the real AI-branch + fallback, and the CDP driver proves the browser itself can be driven once a managed session exists. A real render + click-through still needs a real machine or the main agent's browser — do it on Day-4 before recording the video.

### 4. Demo video prep — requirements CONFIRMED, script ready, NOT recorded

- Verified from the official FAQ (https://firebasehybridaihackathon.devpost.com/details/faqs, fetched 2026-11-29): **video ≤ 3 minutes** (only the first 3 min evaluated), **public YouTube**, linked on the form, English or English subtitles, must show the project working on Web/Chrome. First 30 seconds must show the idea (who it's for, the problem, how Firebase AI Logic makes it work). Upload early — processing can take hours.
- **⚠️ CORRECTION: the Day-3 brief and the build plan said "≤ 5 min" — the official limit is 3 min.** Script retargeted to 2:45 (see `DEMO-VIDEO.md`).
- Other FAQ facts recorded for Day-4: App Check is REQUIRED (debug tokens accepted in submissions; never commit debug tokens / service-account keys / `.env`); repo must show Firebase AI Logic imported and actually called at runtime, not just named in the README; all AI inference must go through Firebase AI Logic; working project URL strongly encouraged but optional; eligibility is by residence — China is NOT in the excluded list; deadline fixed, no extension, commits after it are not evaluated; judging Stage 2 scores 1–5 on four equally weighted criteria (Technological Implementation, Design, Potential Impact, Quality of the Idea).
- `DEMO-VIDEO.md` written: 2:45 script + shot list + recording checklist. NOT recorded yet — it needs the real Firebase config + a real Chrome render (see §5).

### 5. README + submission text — DONE

- `README.md` updated to Day-3 (wired-demo run instructions, new test list, status table).
- `DEVPOST.md` written: tagline, full description, built-with, testing instructions. It does NOT contain the API key. Open Day-4 decision flagged inside: the FAQ both says "put credentials in the testing instructions" and "never include production API keys in your repo, form or instructions" — the draft lets judges test the offline path + watch the video; Kai decides at submit time whether to also paste the key into the Devpost form's judges-only testing-instructions field.
- `index.html` how-note + footer updated to Day-3.

### 6. GitHub repo — DONE

- Created public repo https://github.com/lala1224488686/phishlens (verified: `visibility: PUBLIC`, license detected `Apache-2.0` — the FAQ prefers Apache). Commit `215b140` on `main`, pushed 2026-11-29. `LICENSE` (Apache 2.0), `.gitignore` (refuses `phishlens-config.json`, `firebase-config*.json`, `*.local.json`, `.env*`, plus `agntid-demo/` which belongs to the separate AgntID competition, not this submission). Working tree clean after push. `REPO-NOTE.md` updated to record the repo.

### 7. THE ONE THING THAT STILL NEEDS KAI

**The Firebase web config (the console step).** Everything else for Day-4 is
ready — repo, tests, video script, submission text. What is still missing is
the real `firebaseConfig` from the Firebase console (organizer project
"Firebase AI Logic 3-3281", PhishLens web app — Project settings > Your apps):
Kai (or the main agent in Kai's browser) must copy it and either paste it as
`window.__PHISHLENS_CONFIG__ = {...}` in the DevTools console at demo time,
or place it in `phishlens-config.json` next to the repo folder — and register
the App Check debug token in the console (AI Logic enforces App Check;
localhost needs the debug provider, Step 3). Without that step the app keeps
running on the local heuristic, the status strip keeps saying "waiting for
Firebase config", and the demo video cannot show Nano + cloud working. The
Quota account was issued 2026-11-27 for ~4 days, so this step is on the
critical path to the 2026-12-01 06:00 CST deadline. Nothing to submit to
Devpost yet — Day-4 is the submit step.
