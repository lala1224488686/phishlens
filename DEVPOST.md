# PhishLens — Devpost submission text (Day-3 draft, submit on Day-4)

Project (DRAFT): https://devpost.com/software/phishlens-sp3zoq
Hackathon: #BuildHybridAI 2026 — https://firebasehybridaihackathon.devpost.com
Deadline: 2026-11-30 14:00 PT = 2026-12-01 06:00 CST. Submit early; the
deadline is fixed and commits pushed after it will not be evaluated.

## Submission checklist (from the official FAQ, verified 2026-11-29)

- [ ] Platform selected: **Web (Chrome)**
- [ ] Text description (below)
- [ ] Public repo + open-source license: https://github.com/lala1224488686/phishlens
      (Apache 2.0 — license file visible in the repo; the FAQ prefers Apache)
- [ ] Demo video ≤ 3 min, public on YouTube, link on the form (record Day-4)
- [ ] Working project URL (strongly encouraged, optional) — add if hosted by then
- [ ] Name: Li Changkai — Devpost: https://devpost.com/lala1224488686

## Tagline

Paste it. Know before you click.

## Description (paste into the Devpost form)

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

## Testing instructions (paste into the Devpost form)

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

⚠️ **Day-4 decision for Kai (not decided yet):** the FAQ says "if testing
needs a login, put credentials in the testing instructions" but also "never
include production API keys … in your repo, form or instructions". The draft
above does NOT include the key — judges test the offline path + watch the
video for the live path. If Kai wants judges to be able to run the live path
themselves, he can paste the Firebase web API key into the Devpost form's
testing-instructions field at submit time (judges-only field, not the public
repo). Decide on Day-4; do not put the key in this file or the repo either way.

## Built With (Devpost field)

Firebase AI Logic, Gemini Nano, Gemini, Chrome Prompt API, JavaScript, HTML, CSS

## What was built during the submission period (for the form, if asked)

Everything in the repo: Firebase console wiring (project, web app, AI Logic
with Gemini Developer API), the checker UI with the three-step hybrid flow
strip, the local heuristic pre-screener, 8 labelled demo examples, history,
the hybrid code wiring in `ai.js` (config loaded from outside the repo,
dynamic Firebase SDK import, `PREFER_ON_DEVICE` + `ONLY_IN_CLOUD` models,
structured JSON verdict schema), and the test suites.
