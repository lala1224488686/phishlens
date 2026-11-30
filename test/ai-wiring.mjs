// PhishLens Day-3 AI wiring tests — config-present vs config-absent.
// Covers ai.js resolveConfig / ensureAI / nanoVerdict / cloudVerdict with
// a fake Firebase SDK loader (no network, no real keys, no browser).
// Run: `node test/ai-wiring.mjs` from the phishlens/ folder.
// Each scenario imports ai.js fresh via a ?query cache-buster so module
// state (resolved config, models) is isolated per scenario.
import { fileURLToPath } from "node:url";

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

const VALID_CONFIG = {
  apiKey: "AIzaTEST-FAKE-KEY-FOR-TESTS-ONLY",
  authDomain: "test-project.firebaseapp.com",
  projectId: "test-project",
  storageBucket: "test-project.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890abcdef",
};

// Minimal fake Firebase SDK: records how models are created and returns
// canned JSON verdicts. Mirrors the real SDK's exports used by ai.js.
function makeFakeSdk() {
  const created = [];
  class FakeBackend {}
  const Schema = {
    object: (def) => ({ kind: "object", ...def }),
    array: (def) => ({ kind: "array", ...def }),
    string: () => ({ kind: "string" }),
    number: () => ({ kind: "number" }),
    enumString: (def) => ({ kind: "enumString", ...def }),
  };
  function fakeModel(opts) {
    const model = {
      opts,
      deviceModelInitCalls: 0,
      async initializeDeviceModel(onProgress) {
        this.deviceModelInitCalls++;
        if (onProgress) onProgress(1);
      },
      async generateContent(prompt) {
        const text = String(prompt);
        const isNano = opts.mode === "PREFER_ON_DEVICE";
        let verdict;
        if (/paypa1|parcel-fee|dhl-express-track/i.test(text)) {
          verdict = { verdict: "phishing", confidence: 92, signals: [{ label: "Lookalike domain", detail: "paypa1 uses a digit 1 instead of l", severity: "high" }], advice: "Do not click." };
        } else if (/telegram.*airdrop|gift.?card.*survey/i.test(text)) {
          verdict = { verdict: "uncertain", confidence: 0.55, signals: [{ label: "Prize lure", detail: "free airdrop promise", severity: "medium" }], advice: "Verify in the official app." };
        } else {
          verdict = { verdict: "legitimate", confidence: 88, signals: [], advice: "Nothing looks off." };
        }
        return {
          response: {
            text: () => JSON.stringify(verdict),
            inferenceSource: isNano ? "ON_DEVICE" : "IN_CLOUD",
          },
        };
      },
    };
    created.push(model);
    return model;
  }
  return {
    sdk: {
      initializeApp: (cfg) => ({ __app: true, cfg }),
      getAI: (app, opts) => ({ __ai: true, app, opts }),
      getGenerativeModel: (ai, opts) => fakeModel(opts),
      GoogleAIBackend: FakeBackend,
      InferenceMode: { PREFER_ON_DEVICE: "PREFER_ON_DEVICE", ONLY_IN_CLOUD: "ONLY_IN_CLOUD" },
      Schema,
    },
    created,
  };
}

const origFetch = globalThis.fetch;
let scenario = 0;
async function freshAi() {
  scenario++;
  return import(`../ai.js?scenario=${scenario}`);
}
function setWindowConfig(cfg) {
  globalThis.window = cfg === undefined ? {} : { __PHISHLENS_CONFIG__: cfg };
}
function clearWindow() { delete globalThis.window; }
function setFetchJson(obj, ok = true) {
  globalThis.fetch = async () => ({ ok, json: async () => obj });
}
function restoreFetch() { globalThis.fetch = origFetch; }

// --- Scenario 1: config absent -------------------------------------------
{
  clearWindow();
  globalThis.fetch = async () => { throw new TypeError("Failed to parse URL"); };
  const ai = await freshAi();
  check("absent: isAIConfigured() false", ai.isAIConfigured() === false);
  check("absent: status unconfigured, not stub",
    ai.getAIState().status === "unconfigured" && ai.getAIState().stubDetected === false);
  check("absent: getEngineStatus says waiting for config",
    ai.getEngineStatus().nano.includes("waiting for Firebase config"));
  let nanoErr = "";
  try { await ai.nanoVerdict("https://example.com"); } catch (e) { nanoErr = e.message; }
  check("absent: nanoVerdict throws 'not available / no config'",
    /not available/i.test(nanoErr) && /no Firebase config/i.test(nanoErr), nanoErr.slice(0, 90));
  let cloudErr = "";
  try { await ai.cloudVerdict("https://example.com"); } catch (e) { cloudErr = e.message; }
  check("absent: cloudVerdict throws 'not available / no config'",
    /not available/i.test(cloudErr) && /no Firebase config/i.test(cloudErr));
  check("absent: ensureAI() returns false",
    (await ai.ensureAI()) === false);
  restoreFetch();
}

// --- Scenario 2: config present via window global + fake SDK --------------
{
  setWindowConfig(VALID_CONFIG);
  const ai = await freshAi();
  const { sdk, created } = makeFakeSdk();
  check("window-config: ensureAI() true with fake SDK",
    (await ai.ensureAI({ sdkLoader: async () => sdk })) === true);
  check("window-config: status ready",
    ai.getAIState().status === "ready", JSON.stringify(ai.getAIState()));
  check("window-config: isAIConfigured() true", ai.isAIConfigured() === true);
  check("window-config: status strip says ready",
    ai.getEngineStatus().nano.includes("ready (Gemini Nano"));
  check("window-config: two models created (hybrid + cloud-only)",
    created.length === 2, `got ${created.length}`);
  check("window-config: hybrid model is PREFER_ON_DEVICE",
    created[0].opts.mode === "PREFER_ON_DEVICE");
  check("window-config: cloud model is ONLY_IN_CLOUD",
    created[1].opts.mode === "ONLY_IN_CLOUD");
  check("window-config: cloud model uses gemini-3.5-flash-lite",
    created[1].opts.inCloudParams.model === "gemini-3.5-flash-lite");
  const schema = created[0].opts.inCloudParams.generationConfig.responseSchema;
  check("window-config: verdict schema uses enumString (not Schema.enum)",
    schema.properties.verdict.kind === "enumString"
    && JSON.stringify(schema.properties.verdict.enum) === JSON.stringify(["phishing", "uncertain", "legitimate"]));
  check("window-config: generationConfig asks for application/json",
    created[0].opts.inCloudParams.generationConfig.responseMimeType === "application/json");

  const nano = await ai.nanoVerdict("https://paypa1-secure-login.com/verify");
  check("window-config: nanoVerdict returns phishing + ON_DEVICE",
    nano.verdict === "phishing" && nano.engine === "gemini-nano" && nano.source === "ON_DEVICE",
    JSON.stringify(nano).slice(0, 120));
  check("window-config: nanoVerdict signals parsed",
    nano.signals.length === 1 && nano.signals[0].severity === "high");
  check("window-config: initializeDeviceModel called once",
    created[0].deviceModelInitCalls === 1, `got ${created[0].deviceModelInitCalls}`);
  await ai.nanoVerdict("https://github.com");
  check("window-config: initializeDeviceModel NOT re-called on 2nd check",
    created[0].deviceModelInitCalls === 1);

  const amb = await ai.nanoVerdict("Join our Telegram airdrop bot and claim free tokens!");
  check("window-config: ambiguous input -> uncertain, confidence 0-1 normalized to 55",
    amb.verdict === "uncertain" && amb.confidence === 55, `got ${amb.verdict}/${amb.confidence}`);
  const cloud = await ai.cloudVerdict("https://github.com");
  check("window-config: cloudVerdict returns legitimate + IN_CLOUD",
    cloud.verdict === "legitimate" && cloud.engine === "cloud-gemini" && cloud.source === "IN_CLOUD");
  // Regression (Claude review Day-4, issue 3): when PREFER_ON_DEVICE silently
  // falls back to cloud, the verdict must be relabelled cloud-gemini, not
  // presented as an on-device Nano verdict.
  created[0].generateContent = async () => ({
    response: {
      text: () => JSON.stringify({ verdict: "phishing", confidence: 88, signals: [], advice: "Do not click." }),
      inferenceSource: "IN_CLOUD",
    },
  });
  const fellBack = await ai.nanoVerdict("https://paypa1-secure-login.com/verify");
  check("window-config: nanoVerdict with IN_CLOUD source relabels engine to cloud-gemini",
    fellBack.verdict === "phishing" && fellBack.engine === "cloud-gemini" && fellBack.source === "IN_CLOUD",
    JSON.stringify(fellBack).slice(0, 120));
  clearWindow();
}

// --- Scenario 3: config present via fetch (phishlens-config.json) ---------
{
  clearWindow();
  setFetchJson(VALID_CONFIG);
  const ai = await freshAi();
  const { sdk } = makeFakeSdk();
  check("fetch-config: ensureAI() true via fetched config",
    (await ai.ensureAI({ sdkLoader: async () => sdk })) === true);
  check("fetch-config: source recorded as the config file",
    ai.getAIState().source === "phishlens-config.json (outside repo)",
    String(ai.getAIState().source));
  restoreFetch();
}

// --- Scenario 4: STUB- config is detected and ignored ----------------------
{
  setWindowConfig({ ...VALID_CONFIG, apiKey: "STUB-FAKE-API-KEY-DO-NOT-USE" });
  const ai = await freshAi();
  check("stub-config: isAIConfigured() false", ai.isAIConfigured() === false);
  check("stub-config: stubDetected true",
    ai.getAIState().stubDetected === true);
  check("stub-config: ensureAI() false",
    (await ai.ensureAI()) === false);
  check("stub-config: status strip says stub detected",
    ai.getEngineStatus().nano.includes("stub config detected"));
  let err = "";
  try { await ai.nanoVerdict("https://example.com"); } catch (e) { err = e.message; }
  check("stub-config: nanoVerdict error mentions STUB",
    /STUB/i.test(err), err.slice(0, 90));
  clearWindow();
}

// --- Scenario 5: incomplete config (missing appId) --------------------------
{
  setWindowConfig({ apiKey: "AIzaTEST", projectId: "test-project" });
  const ai = await freshAi();
  check("incomplete-config: isAIConfigured() false", ai.isAIConfigured() === false);
  check("incomplete-config: ensureAI() false",
    (await ai.ensureAI()) === false);
  clearWindow();
}

// --- Scenario 6: SDK load failure -------------------------------------------
{
  setWindowConfig(VALID_CONFIG);
  const ai = await freshAi();
  check("sdk-failure: ensureAI() false when loader throws",
    (await ai.ensureAI({ sdkLoader: async () => { throw new Error("network down"); } })) === false);
  check("sdk-failure: status error with reason",
    ai.getAIState().status === "error" && /network down/.test(ai.getAIState().error || ""),
    JSON.stringify(ai.getAIState()));
  let err = "";
  try { await ai.nanoVerdict("https://example.com"); } catch (e) { err = e.message; }
  check("sdk-failure: nanoVerdict throws clear SDK error",
    /SDK init failed/i.test(err), err.slice(0, 90));
  clearWindow();
}

// --- Scenario 7: bad model output is rejected, not shown --------------------
{
  setWindowConfig(VALID_CONFIG);
  const ai = await freshAi();
  const { sdk, created } = makeFakeSdk();
  await ai.ensureAI({ sdkLoader: async () => sdk });
  // Make the hybrid model return garbage JSON.
  created[0].generateContent = async () => ({ response: { text: () => "not json at all", inferenceSource: "ON_DEVICE" } });
  let err = "";
  try { await ai.nanoVerdict("https://example.com"); } catch (e) { err = e.message; }
  check("bad-output: non-JSON verdict throws instead of rendering",
    /non-JSON/i.test(err), err.slice(0, 90));
  clearWindow();
}

const failed = results.filter((r) => !r.ok).length;
console.log(failed === 0
  ? `\nAll ${results.length} AI wiring checks passed.`
  : `\n${failed} of ${results.length} AI wiring checks FAILED.`);
process.exit(failed === 0 ? 0 : 1);
