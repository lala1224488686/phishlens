# PhishLens — Devpost Submit Packet (Day-4, 2026-11-30)

Project (DRAFT): https://devpost.com/software/phishlens-sp3zoq
Hackathon: #BuildHybridAI 2026 — https://firebasehybridaihackathon.devpost.com
Deadline: **2026-12-01 06:00 CST** (2026-11-30 14:00 PT). Fixed, no extension.
Submitter: Kai (Li Changkai), Devpost account `lala1224488686`.
Repo (public, Apache 2.0): https://github.com/lala1224488686/phishlens — commit `962bb22`, working tree clean, in sync with `origin/main` (verified Day-4 08:52).
Tests Day-4 re-run: check 8/8, dom-harness 17/17, ai-wiring 36/36, dom-ai-fallback 6/6 — all green. Browser check skips on this VM (sandbox network block, unchanged from Day-3).

> Status: **NOT SUBMITTED YET.** This packet is ready to paste. Submission itself
> needs Kai's browser login (Devpost account `lala1224488686`) — see §5.
> Claude review (§10) is 81/100 after fixes — still below 90 because the demo
> video does not exist yet. Do not submit before the video is recorded.

## 1. Title

PhishLens

## 2. Tagline

Paste it. Know before you click.

## 3. Description (paste into the Devpost form)

**PhishLens screens suspicious links and messages for phishing in seconds.**
Gemini Nano on-device gives an instant, private first verdict for free, and
Firebase AI Logic falls back to cloud Gemini only for ambiguous cases,
returning the evidence and the exact risky signals. It is built for everyday
users who get scam messages daily and need an answer before they click.

**How it uses Firebase AI Logic (hybrid inference):** one hybrid model created
with `InferenceMode.PREFER_ON_DEVICE` — it runs the first verdict on Gemini
Nano in Chrome when available and falls back to cloud Gemini automatically
when it is not. When Nano says "uncertain", a second, cloud-only model
(`InferenceMode.ONLY_IN_CLOUD`, `gemini-3.5-flash-lite`) reviews the case and
returns the full evidence. Both engines return the same structured JSON
verdict (`verdict`, `confidence`, `signals`, `advice`) through a
`responseSchema`, so the UI renders on-device and cloud verdicts identically.
The app shows which engine answered every check and how long it took — and
for on-device verdicts, the pasted text never leaves the browser.

**What it does:** paste a link, SMS, email or chat message and get a verdict
(Likely phishing / Uncertain / Likely legitimate) with confidence, a list of
concrete signals (lookalike/typosquat domains, URL shorteners, urgency or
prize language, credential and payment requests, mismatched sender domains)
and what-to-do advice. Eight labelled demo examples (real phishing patterns:
DHL parcel-fee SMS, PayPal typosquat, Telegram airdrop bots, gift-card
surveys; plus legitimate messages) with category filters, and a local
history kept in `localStorage` only. A local heuristic pre-screener runs
fully offline as a cross-check and as the fallback when the AI path is
unavailable — so the app works end-to-end with no key and no network.

**Why hybrid:** the first verdict is private (sensitive message text stays on
the device), free and instant — exactly the checks people run dozens of times
a day. The cloud is spent only where it earns its keep: the unclear cases
that need real reasoning and evidence.

**Built with:** Firebase AI Logic (Hybrid Inference SDK v13), Gemini Nano
(Chrome Prompt API), Gemini in the cloud, vanilla HTML/CSS/JS — no build step,
no server code. **Built during the submission period** (Nov 27–30, 2026):
console wiring, UI, demo data, hybrid code wiring and tests are all new work
for this hackathon.

## 4. Testing instructions (paste into the Devpost form)

No login or account needed — the app runs entirely in the browser.

1. Serve the repo folder statically, e.g. `python3 -m http.server 8000` inside
   the `phishlens` folder, then open `http://localhost:8000`.
2. Click any of the 8 demo examples (2 phishing, 3 legitimate, 3 ambiguous)
   or paste your own suspicious link/message and click Check.
3. The verdict card shows the verdict, confidence, signals, advice, check
   time and which engine answered. History is stored in `localStorage` only.
4. Offline path (works with no key and no network): the local heuristic
   pre-screener answers every check, so the full flow is testable as-is.
5. Live Nano + cloud path: the demo video shows it working end-to-end
   (Nano first verdict, cloud review on uncertain). To run it yourself, paste
   the Firebase web config from the Firebase console in the browser DevTools
   console as `window.__PHISHLENS_CONFIG__ = {...}` before clicking Check —
   the status strip then flips to "ready (Gemini Nano)" and checks go
   Nano-first, cloud-only-when-ambiguous. (The key is never committed to the
   repo; see README.md.)

## 5. Built With (Devpost field)

Firebase AI Logic, Gemini Nano, Gemini, Chrome Prompt API, JavaScript, HTML, CSS

## 6. Other form fields

- **Platform:** Web (Chrome)
- **Demo video:** public YouTube link, ≤ 3 min — ⚠️ **NOT RECORDED YET**
  (see §8; needs Kai's Firebase config + App Check debug token + a real
  Chrome on a real machine).
- **Working project URL:** https://lala1224488686.github.io/phishlens/
  (GitHub Pages, enabled Day-4, verified HTTP 200 — serves the app; live
  Nano + cloud path still needs the Firebase config at demo time, offline
  path works as-is).
- **Repository:** https://github.com/lala1224488686/phishlens
- **License:** Apache 2.0 (LICENSE file in repo).

## 7. FAQ decision — API key in the testing-instructions field (Kai decides at submit time)

The official FAQ says both "if testing needs a login, put credentials in the
testing instructions" and "never include production API keys in your repo,
form or instructions". The packet above does **NOT** include the key: judges
test the offline path + watch the video for the live path. If Kai wants
judges to run the live path themselves, he may paste the Firebase web API
key into the Devpost form's testing-instructions field at submit time
(judges-only field, not the public repo). **Default: do not paste.** The key
is never written into any file, chat log, or this packet.

## 8. Demo video status (Day-4)

**NOT recorded.** This VM cannot record a usable video: the sandboxed Chrome
cannot reach a local server (Day-3 log: `ERR_CONNECTION_REFUSED` /
`ERR_INTERNET_DISCONNECTED` on every route; no egress proxy socket) and there
is no real-browser render on this machine. Recording needs, in order:
(1) Kai copies the real Firebase web config from the console (project
"Firebase AI Logic 3-3281", PhishLens web app) and pastes it as
`window.__PHISHLENS_CONFIG__ = {...}` in DevTools (or places
`phishlens-config.json` next to the repo folder); (2) Kai registers the App
Check debug token in the console; (3) a real Chrome ≥ 139 on a real machine
with Nano ready (`LanguageModel.availability()` → `available`); (4) record
per the 2:45 script in `DEMO-VIDEO.md`, upload to YouTube as **Public**
(processing can take hours — do this as early as possible); (5) paste the
YouTube link into the Devpost form. **Do not record against the local
heuristic stand-in** — the video must show Nano + cloud working.

## 9. Exact steps Kai must do to submit (in order)

1. **Firebase config (console, ~5 min):** sign in to the Firebase console
   with the Sprint 3 Google account → project "Firebase AI Logic 3-3281" →
   Project settings → Your apps → PhishLens web app → copy the
   `firebaseConfig` object. Keep it off-screen and out of any file/chat.
2. **App Check debug token (~5 min):** open the app locally, set
   `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` before init, load the page,
   copy the debug token printed in the DevTools console → Firebase console →
   Security > App Check > Apps → PhishLens → Manage debug tokens → register
   it. (Without this, cloud calls are rejected.)
3. **Verify the live path (~10 min):** with the config pasted as
   `window.__PHISHLENS_CONFIG__ = {...}` in DevTools, click an ambiguous
   demo (Telegram airdrop) — the status strip must say "ready (Gemini
   Nano)" and the verdict card must show the "First verdict (Gemini Nano…)"
   line. If it does not, stop and tell jzx — do not record.
4. **Record the video (~30 min):** follow `DEMO-VIDEO.md` (2:45 script,
   ≤ 3:00 hard cap, English narration or subtitles, 1080p, clean browser,
   never show the API key on screen).
5. **Upload to YouTube as Public** and copy the link (processing can take
   hours — upload immediately after recording).
6. **Log in to Devpost** as `lala1224488686` → open the draft
   https://devpost.com/software/phishlens-sp3zoq → paste §1–§5 above into
   the matching fields, set Platform = Web (Chrome), paste the YouTube link,
   confirm the repo link.
7. **Decide §7** (key in testing instructions: default NO — leave as drafted).
8. **Click Submit** before **2026-12-01 06:00 CST**. Confirm the project page
   shows "Submitted" and tell jzx the confirmation.

## 10. Claude review (Day-4)

Full review, scores, and fix log: `CLAUDE-REVIEW-DAY4.md`.

- **First review (claude-opus-5-5, 2026-11-30 ~09:00): 72/100 — FAIL.**
  Sub-scores: Technological Implementation 3/5, Design 4/5, Potential
  Impact 4/5, Quality of the Idea 4/5.
- **Re-review after fixes (same model, 2026-11-30 ~09:15): 81/100 — FAIL.**
  Sub-scores: 4/5, 4/5, 4/5, 5/5. All fixable items from both rounds were
  then fixed (test-count docs 35→36, file-header diary text, DEVPOST.md
  DRAFT framing, README repo-row icon, Pages URL added to the packet).
- **Remaining blocker (cannot be fixed from this machine): the demo video
  does not exist and the live Firebase AI Logic path has never run in a
  real browser.** Both need Kai's Firebase config + App Check debug token
  + a real Chrome on a real machine. The re-review estimates ~91 once the
  video exists and all fixes are in — but without the video the submission
  cannot reach 90, because a required Devpost field would be blank.
- **Do not submit before the video is recorded and uploaded.** The packet
  is otherwise ready to paste.
