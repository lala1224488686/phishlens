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
