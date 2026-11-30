/**
 * PhishLens — AI integration points (Firebase AI Logic, Hybrid Inference)
 * ==========================================================================
 * STATUS (Day-3, 2026-11-29): CODE WIRED — CONFIG NOT STORED.
 * The Firebase side was done in the console on Day-1 (organizer project
 * "Firebase AI Logic 3-3281", fb-ailogic26vrt-3281; PhishLens web app
 * registered; Firebase AI Logic with the Gemini Developer API provider
 * enabled and tested OK; $0 spent). This file now contains the real
 * wiring: config is loaded at runtime from OUTSIDE the repo, the Firebase
 * SDK is loaded dynamically from the CDN, and nanoVerdict() /
 * cloudVerdict() make real SDK calls.
 *
 * HARD RULE — the Firebase web API key / firebaseConfig value lives ONLY
 * in the Firebase console and must NEVER be written into this repo, any
 * file inside it, a chat log, or a report. Config reaches the app by one
 * of two paths, both outside the repo:
 *   1. Paste-at-demo-time: in the browser DevTools console, before
 *      clicking Check, run:
 *        window.__PHISHLENS_CONFIG__ = { apiKey, authDomain, projectId,
 *          storageBucket, messagingSenderId, appId };   // from console
 *      The app picks it up lazily on the next check (no reload needed).
 *   2. Config file outside the repo: place a `phishlens-config.json`
 *      next to (not inside) the phishlens/ folder and serve the parent
 *      folder, e.g. `cd goal-13 && python3 -m http.server 8123`, then
 *      open http://127.0.0.1:8123/phishlens/ — the app fetches
 *      ../phishlens-config.json. A file with a placeholder apiKey
 *      starting with "STUB-" is detected and IGNORED on purpose, so a
 *      wiring-test stub can never be mistaken for a real config.
 * Serving phishlens/ itself as the server root makes path 2 return 404
 * (the file is outside the root) — that is expected; use path 1 then.
 *
 * SDK shapes below come from the official Firebase AI Logic docs
 * (hybrid quickstart + structured output), re-verified 2026-11-29:
 *   https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
 *   https://firebase.google.com/docs/ai-logic/generate-structured-output
 * CORRECTION (Day-3): the Day-1 notes wrote Schema.enum([...]) — the
 * real Web SDK call is Schema.enumString({ enum: [...] }); see
 * buildVerdictSchema(). The Day-1 note is corrected in INTEGRATION-NOTES.
 *
 * Until a real config is loaded, app.js keeps using the local heuristic
 * stand-in (heuristics.js) and this module reports `configured: false`.
 * If the AI path fails at runtime (bad key, no network, App Check not
 * set up — App Check is auto-enforced for AI Logic, localhost needs the
 * debug token registered in the console, see INTEGRATION-NOTES.md Step 3),
 * app.js falls back to the heuristic and logs the reason.
 */

// ---------------------------------------------------------------------------
// Firebase config — EMPTY ON PURPOSE until resolveConfig() fills it at
// runtime from outside the repo. Do not paste real values here.
// ---------------------------------------------------------------------------
export const firebaseConfig = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
};

export const CLOUD_MODEL = "gemini-3.5-flash-lite"; // default cloud fallback model (Firebase AI Logic JS SDK v13.0.0+)
const SDK_VERSION = "13.0.0"; // pinned; CDN files verified HTTP 200 on 2026-11-29
const SDK_BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}`;
const CONFIG_FILE_URL = "../phishlens-config.json"; // outside the repo dir

// ---------------------------------------------------------------------------
// Module state
// ---------------------------------------------------------------------------
let resolvedConfig = null; // valid config once resolveConfig() finds one
let configSource = null; // "window.__PHISHLENS_CONFIG__" | "phishlens-config.json"
let stubDetected = false; // a STUB- placeholder config was found and ignored
let aiState = { status: "unconfigured", source: null, error: null };
let sdkLoaderOverride = null; // tests only: inject a fake SDK module
let models = null; // { hybridModel, cloudOnlyModel } once initialized
let initPromise = null; // dedupes concurrent ensureAI() calls
let deviceModelInitialized = false;

/** Test-only reset (used by test/ai-wiring.mjs to isolate scenarios). */
export function resetAIForTests() {
  resolvedConfig = null;
  configSource = null;
  stubDetected = false;
  aiState = { status: "unconfigured", source: null, error: null };
  sdkLoaderOverride = null;
  models = null;
  initPromise = null;
  deviceModelInitialized = false;
  for (const k of Object.keys(firebaseConfig)) firebaseConfig[k] = "";
}

/** Current AI state for the UI / diagnostics (no secrets in it). */
export function getAIState() {
  return { ...aiState, stubDetected, source: configSource };
}

function isValidConfig(cfg) {
  return Boolean(
    cfg && typeof cfg === "object"
    && typeof cfg.apiKey === "string" && cfg.apiKey.trim()
    && typeof cfg.projectId === "string" && cfg.projectId.trim()
    && typeof cfg.appId === "string" && cfg.appId.trim(),
  );
}

function isStubConfig(cfg) {
  return Boolean(cfg && typeof cfg === "object"
    && typeof cfg.apiKey === "string" && cfg.apiKey.startsWith("STUB-"));
}

/** Validate a candidate config object; returns it if usable, else null. */
function pickConfig(candidate) {
  if (!candidate || typeof candidate !== "object") return null;
  if (isStubConfig(candidate)) {
    // A clearly-marked wiring-test stub: never treat it as a real config.
    stubDetected = true;
    return null;
  }
  return isValidConfig(candidate) ? candidate : null;
}

async function fetchConfigFile() {
  try {
    if (typeof fetch !== "function") return null;
    const res = await fetch(CONFIG_FILE_URL);
    if (!res || !res.ok) return null; // 404 when served from phishlens/ itself: expected
    return await res.json();
  } catch {
    return null; // relative-URL fetch in Node, network error, bad JSON: no config
  }
}

/**
 * Resolve the Firebase config from outside the repo (lazy — runs on the
 * first check, so a paste-at-demo-time window.__PHISHLENS_CONFIG__ set in
 * the DevTools console is picked up without a reload).
 * @returns {Promise<object|null>}
 */
export async function resolveConfig() {
  if (resolvedConfig) return resolvedConfig;
  // 1. Paste-at-demo-time global (checked lazily, every time, until found).
  if (typeof window !== "undefined") {
    const fromWindow = pickConfig(window.__PHISHLENS_CONFIG__);
    if (fromWindow) {
      resolvedConfig = fromWindow;
      configSource = "window.__PHISHLENS_CONFIG__";
    }
  }
  // 2. Config file outside the repo dir.
  if (!resolvedConfig) {
    const fromFile = pickConfig(await fetchConfigFile());
    if (fromFile) {
      resolvedConfig = fromFile;
      configSource = "phishlens-config.json (outside repo)";
    }
  }
  if (resolvedConfig) {
    Object.assign(firebaseConfig, {
      apiKey: resolvedConfig.apiKey || "",
      authDomain: resolvedConfig.authDomain || "",
      projectId: resolvedConfig.projectId || "",
      storageBucket: resolvedConfig.storageBucket || "",
      messagingSenderId: resolvedConfig.messagingSenderId || "",
      appId: resolvedConfig.appId || "",
    });
  }
  return resolvedConfig;
}

/** True once a real (non-stub) config has been resolved. */
export function isAIConfigured() {
  if (resolvedConfig) return true;
  // Fast sync path: config pasted before page load via a <script> or console.
  if (typeof window !== "undefined") {
    const fromWindow = pickConfig(window.__PHISHLENS_CONFIG__);
    if (fromWindow) {
      resolvedConfig = fromWindow;
      configSource = "window.__PHISHLENS_CONFIG__";
      return true;
    }
  }
  return false;
}

/**
 * Engine status for the UI status strip.
 * @returns {{ local: string, nano: string, cloud: string, configured: boolean }}
 */
export function getEngineStatus() {
  const configured = isAIConfigured();
  const state = getAIState();
  if (configured && state.status === "ready") {
    return {
      configured: true,
      local: "active — local heuristic (offline cross-check)",
      nano: "ready (Gemini Nano, Chrome ≥ 139)",
      cloud: `ready (cloud Gemini, ${CLOUD_MODEL})`,
    };
  }
  if (configured && state.status === "error") {
    const why = (state.error || "SDK init failed").slice(0, 80);
    return {
      configured: true,
      local: "active — local heuristic (offline cross-check)",
      nano: `config found — SDK init failed: ${why}`,
      cloud: `config found — SDK init failed: ${why}`,
    };
  }
  if (stubDetected) {
    return {
      configured: false,
      local: "active — local check (offline, no key)",
      nano: "stub config detected — replace it with the real Firebase console config",
      cloud: "stub config detected — real Firebase config needed",
    };
  }
  return {
    configured: false,
    local: "active — local check (offline, no key)",
    nano: "waiting for Firebase config (see README)",
    cloud: "waiting for Firebase config (see README)",
  };
}

// ---------------------------------------------------------------------------
// SDK loading (dynamic import — the app has no build step, so Firebase
// comes from the CDN; in Node the https: import fails and is caught).
// ---------------------------------------------------------------------------
async function defaultSdkLoader() {
  const [appMod, aiMod] = await Promise.all([
    import(`${SDK_BASE}/firebase-app.js`),
    import(`${SDK_BASE}/firebase-ai.js`),
  ]);
  return { ...appMod, ...aiMod };
}

/**
 * Structured JSON verdict schema — the same schema both engines must
 * return (supported on-device and in-cloud). Built from the imported
 * Schema class so it works with the real SDK and with test fakes.
 * NOTE: enum fields use Schema.enumString({ enum: [...] }) — the Web SDK
 * has no Schema.enum(); the Day-1 notes had this wrong, corrected Day-3.
 */
function buildVerdictSchema(Schema) {
  return Schema.object({
    properties: {
      verdict: Schema.enumString({ enum: ["phishing", "uncertain", "legitimate"] }),
      confidence: Schema.number(),
      signals: Schema.array({
        items: Schema.object({
          properties: {
            label: Schema.string(),
            detail: Schema.string(),
            severity: Schema.enumString({ enum: ["high", "medium", "low"] }),
          },
        }),
      }),
      advice: Schema.string(),
    },
  });
}

// Nano's on-device context window is small (~9k tokens shared by prompt
// + output) — keep the Nano prompt short and single-turn.
const NANO_SYSTEM_PROMPT = `You are PhishLens, a phishing detector. Judge whether the pasted link or message is a phishing attempt. Reply with JSON only: {"verdict": "phishing" | "uncertain" | "legitimate", "confidence": 0-100, "signals": [{"label": "...", "detail": "...", "severity": "high" | "medium" | "low"}], "advice": "one short sentence telling the user what to do"}. Say "uncertain" when the evidence is mixed or the link could be legitimate. Look for: lookalike/typosquat domains, URL shorteners, IP hosts, urgency or prize language, requests for passwords, codes or payments, sender domains that do not match the claimed brand.`;

const CLOUD_SYSTEM_PROMPT = `You are PhishLens, a phishing detector. The on-device first verdict was uncertain, so look closer. Reply with JSON only: {"verdict": "phishing" | "uncertain" | "legitimate", "confidence": 0-100, "signals": [{"label": "...", "detail": "...", "severity": "high" | "medium" | "low"}], "advice": "one or two sentences with the safest next step"}. Quote the exact risky domain, phrase or pattern in each signal's detail, explain the evidence, and say "uncertain" rather than guessing when the evidence is genuinely mixed. Look for: lookalike/typosquat domains, URL shorteners, IP hosts, urgency or prize language, requests for passwords, codes or payments, sender domains that do not match the claimed brand, and mismatched or newly-registered domains.`;

/** Human-readable reason why the AI path is unavailable (no secrets). */
function describeAIProblem() {
  if (stubDetected) {
    return "a STUB config was found — replace it with the real Firebase console config (see ai.js header)";
  }
  if (aiState.status === "error" && aiState.error) return `SDK init failed: ${aiState.error}`;
  return "no Firebase config found — paste window.__PHISHLENS_CONFIG__ at demo time or place phishlens-config.json outside the repo (see ai.js header)";
}

/**
 * Resolve config + load the Firebase SDK + create the two models.
 * Safe to call repeatedly; init runs once. Returns true when ready.
 * @param {{ sdkLoader?: () => Promise<object> }} [options] — tests only
 */
export async function ensureAI(options = {}) {
  if (options.sdkLoader) sdkLoaderOverride = options.sdkLoader;
  if (models) return true;
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const config = await resolveConfig();
    if (!config) {
      aiState = { status: "unconfigured", source: null, error: null };
      return false;
    }
    try {
      const sdk = await (sdkLoaderOverride
        ? sdkLoaderOverride()
        : defaultSdkLoader());
      const { initializeApp, getAI, getGenerativeModel, GoogleAIBackend, InferenceMode, Schema } = sdk;
      if (!initializeApp || !getAI || !getGenerativeModel || !GoogleAIBackend || !InferenceMode || !Schema) {
        throw new Error("Firebase SDK module is missing an expected export (initializeApp/getAI/getGenerativeModel/GoogleAIBackend/InferenceMode/Schema)");
      }
      const app = initializeApp(config);
      // App Check is auto-enforced for AI Logic. Localhost dev needs the
      // debug provider: set window.__PHISHLENS_APPCHECK_DEBUG__ = true and
      // register the printed debug token in the console (INTEGRATION-NOTES
      // Step 3). The reCAPTCHA site key comes from the console too; without
      // it we skip App Check init here and let the SDK surface the error.
      if (typeof window !== "undefined" && window.__PHISHLENS_APPCHECK_DEBUG__
        && sdk.initializeAppCheck && sdk.ReCaptchaEnterpriseProvider
        && window.__PHISHLENS_RECAPTCHA_SITE_KEY__) {
        globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
        sdk.initializeAppCheck(app, {
          provider: new sdk.ReCaptchaEnterpriseProvider(window.__PHISHLENS_RECAPTCHA_SITE_KEY__),
          isTokenAutoRefreshEnabled: true,
        });
      }
      const ai = getAI(app, { backend: new GoogleAIBackend() });
      const verdictSchema = buildVerdictSchema(Schema);
      const generationConfig = {
        responseMimeType: "application/json",
        responseSchema: verdictSchema,
      };
      // One model, hybrid mode: prefers on-device Gemini Nano, falls back
      // to cloud Gemini automatically when Nano is unavailable.
      const hybridModel = getGenerativeModel(ai, {
        mode: InferenceMode.PREFER_ON_DEVICE,
        inCloudParams: { model: CLOUD_MODEL, generationConfig },
      });
      // Cloud-only model, used when the Nano verdict is ambiguous and we
      // want the full evidence + exact risky signals from the bigger model.
      const cloudOnlyModel = getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_IN_CLOUD,
        inCloudParams: { model: CLOUD_MODEL, generationConfig },
      });
      models = { hybridModel, cloudOnlyModel };
      aiState = { status: "ready", source: configSource, error: null };
      return true;
    } catch (err) {
      aiState = { status: "error", source: configSource, error: String(err && err.message ? err.message : err) };
      return false;
    }
  })();
  return initPromise;
}

/** Normalize + validate a model's JSON verdict into the app's shape. */
function parseVerdict(text, engine) {
  let data;
  try {
    data = JSON.parse(String(text));
  } catch {
    throw new Error(`AI returned non-JSON output (${engine})`);
  }
  const verdict = data && data.verdict;
  if (verdict !== "phishing" && verdict !== "uncertain" && verdict !== "legitimate") {
    throw new Error(`AI returned an invalid verdict (${engine}): ${String(verdict).slice(0, 40)}`);
  }
  let confidence = Number(data.confidence);
  if (!Number.isFinite(confidence)) confidence = 50;
  if (confidence > 0 && confidence <= 1) confidence *= 100; // 0–1 scale → 0–100
  confidence = Math.max(0, Math.min(100, Math.round(confidence)));
  const signals = Array.isArray(data.signals) ? data.signals.filter(
    (s) => s && typeof s.label === "string" && typeof s.detail === "string",
  ).map((s) => ({
    label: s.label,
    detail: s.detail,
    severity: ["high", "medium", "low"].includes(s.severity) ? s.severity : "medium",
  })) : [];
  return {
    verdict,
    confidence,
    signals,
    advice: typeof data.advice === "string" ? data.advice : "",
    engine,
  };
}

/**
 * On-device first verdict via Gemini Nano (Chrome Prompt API, via the
 * Firebase AI Logic hybrid SDK). Must run after a user gesture (the Check
 * button click) and before the first generateContent() — the SDK downloads
 * Nano on first use, so the progress callback reports it.
 *
 * @param {string} input - pasted link and/or message text
 * @param {(progress: number) => void} [onProgress] - Nano download progress 0–1
 * @returns {Promise<{verdict:string, confidence:number, signals:Array, advice:string, engine:string, source:string}>}
 */
export async function nanoVerdict(input, onProgress) {
  const ready = await ensureAI();
  if (!ready || !models) throw new Error(`Gemini Nano is not available: ${describeAIProblem()}.`);
  if (!deviceModelInitialized) {
    await models.hybridModel.initializeDeviceModel(
      typeof onProgress === "function"
        ? (p) => onProgress(p)
        : (p) => console.log(`Nano download: ${Math.round(p * 10000) / 100}%`),
    );
    deviceModelInitialized = true;
  }
  const result = await models.hybridModel.generateContent(
    NANO_SYSTEM_PROMPT + "\n\n" + String(input).slice(0, 8000),
  );
  const verdict = parseVerdict(result.response.text(), "gemini-nano");
  // SDK v12.5.0+: tells you which engine actually answered.
  verdict.source = result.response.inferenceSource || "unknown";
  // PREFER_ON_DEVICE silently falls back to cloud when Nano is unavailable
  // or still downloading — relabel so the UI never claims a cloud verdict
  // was on-device (Claude review Day-4, issue 3).
  if (verdict.source === "IN_CLOUD") verdict.engine = "cloud-gemini";
  return verdict;
}

/**
 * Cloud verdict via Gemini (Firebase AI Logic, cloud-only model).
 * Used when the Nano verdict is "uncertain" or Nano is unavailable.
 *
 * @param {string} input - pasted link and/or message text
 * @returns {Promise<{verdict:string, confidence:number, signals:Array, advice:string, engine:string, source:string}>}
 */
export async function cloudVerdict(input) {
  const ready = await ensureAI();
  if (!ready || !models) throw new Error(`Cloud Gemini is not available: ${describeAIProblem()}.`);
  const result = await models.cloudOnlyModel.generateContent(
    CLOUD_SYSTEM_PROMPT + "\n\n" + String(input).slice(0, 8000),
  );
  const verdict = parseVerdict(result.response.text(), "cloud-gemini");
  verdict.source = result.response.inferenceSource || "unknown";
  return verdict;
}

/**
 * The end-to-end flow (used by app.js once isAIConfigured() is true):
 *   1. nanoVerdict(input) — instant, private, free.
 *   2. If verdict is "uncertain" (or Nano throws / is unavailable),
 *      cloudVerdict(input) — full evidence + exact risky signals.
 *   3. The local heuristic result is kept as a cross-check and shown
 *      alongside the AI verdict; on any AI failure app.js falls back to
 *      the heuristic entirely.
 */
export const FLOW = "nano-first → cloud-on-ambiguous";
