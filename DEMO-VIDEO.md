# PhishLens — Demo video script & shot list (Day-3 prep)

## Requirements (verified 2026-11-29 from the official FAQ)

Source: https://firebasehybridaihackathon.devpost.com/details/faqs

- **Length: up to 3 minutes** — only the first 3 minutes may be evaluated.
  (⚠️ CORRECTION: the Day-3 task brief and the build plan said "≤ 5 min" — the
  official limit is **3 min**. Target 2:45, hard cap 3:00.)
- **Public YouTube upload**, link pasted on the Devpost submission form.
  Upload early — YouTube processing can take hours.
- **English** (or English subtitles).
- Must show the project **working on the platform it was built for** (Web/Chrome).
- **First 30 seconds must show the idea**: who it's for, the problem it solves,
  and how Firebase AI Logic makes it work (advice from Cynthia Jiang, Firebase
  engineering, at the Build Session). Judges may evaluate from the video alone,
  so show the hybrid features working early.
- Avoid third-party logos, trademarks, or content you don't have rights to.
- No copyrighted music. No API keys / secrets on screen, ever.

## Script (target 2:45)

| Time | Shot | Narration (English, spoken or captioned) |
|---|---|---|
| 0:00–0:08 | Title card: "PhishLens — Paste it. Know before you click." + the app open in Chrome | "Every day, people get scam texts and emails — and one wrong click can empty an account." |
| 0:08–0:20 | Phone-style scam SMS on screen (the DHL parcel-fee demo text), finger hovering over the link | "PhishLens answers before you click. Paste a suspicious link or message — and check it in seconds." |
| 0:20–0:30 | Flow strip (Paste → On-device first verdict → Cloud review only when uncertain), status strip showing "Gemini Nano: ready" | "It runs on Firebase AI Logic hybrid inference: Gemini Nano on your device gives the first verdict — private, instant, free — and cloud Gemini only reviews the unclear cases." |
| 0:30–1:05 | **LIVE DEMO 1 — phishing.** Click the DHL parcel-fee demo card → verdict card: "Likely phishing", confidence, signals (lookalike domain, urgency), advice. Cursor points at "checked in N ms" and the privacy line "the text never left your browser". | "Here's a parcel-fee scam. Nano flags it on-device in milliseconds — the text never leaves the browser." |
| 1:05–1:45 | **LIVE DEMO 2 — ambiguous → cloud review.** Click the Telegram airdrop demo card → Nano verdict "Uncertain" appears first, then the cloud review card with full evidence and exact signals. Point at the "First verdict (Gemini Nano…)" line. | "This airdrop message is genuinely unclear — so Nano says uncertain, and cloud Gemini takes a closer look and returns the full evidence." |
| 1:45–2:15 | **Proof shot (optional but strong):** DevTools Network tab during a Nano verdict — no requests leave the browser; then during a cloud review — one request to the Firebase endpoint. | "On-device means on-device: nothing leaves the browser for the first verdict. Only the uncertain cases go to the cloud." |
| 2:15–2:35 | Architecture in one breath: show `ai.js` (30 s, no secrets visible) — `PREFER_ON_DEVICE` hybrid model + `ONLY_IN_CLOUD` review model + the JSON verdict schema; the local heuristic as offline fallback. | "Under the hood: one hybrid model that prefers Nano, a cloud-only model for the review, and a structured JSON verdict — with a local heuristic as the offline fallback." |
| 2:35–2:45 | Closing card: who it's for (anyone who gets scam messages daily), repo + project links on screen. | "PhishLens — for everyone who gets scam messages daily. Paste it. Know before you click." |

## Recording checklist (do NOT record until every box is ticked)

- [ ] Real browser: Chrome ≥ 139 on a real machine (this VM's sandboxed Chrome
  cannot reach a local server — see INTEGRATION-NOTES.md Day-3 log).
- [ ] Nano ready: `chrome://flags` → "Gemma 4 for Built-in AI" enabled
  (FAQ wording; the Day-1 notes used `#prompt-api-for-gemini-nano-multimodal-input` —
  enable whichever flag the installed Chrome shows), restart Chrome, then
  DevTools console: `await LanguageModel.availability()` prints `available`
  (run `await LanguageModel.create()` first if it says `downloadable`).
- [ ] Real Firebase config loaded: paste `window.__PHISHLENS_CONFIG__ = {...}`
  in the DevTools console BEFORE the demo clicks — and keep the console
  closed / the paste off-camera. **Never show the API key on screen.**
  (Alternative: serve from `goal-13/` with the real `phishlens-config.json`
  next to the repo folder — also never on screen.)
- [ ] App Check debug token registered in the Firebase console (AI Logic
  enforces App Check; localhost needs the debug provider — see
  INTEGRATION-NOTES.md Step 3). Verify one ambiguous demo actually reaches
  the cloud (the "First verdict (Gemini Nano…)" line appears) before recording.
- [ ] Quota account still valid (issued 2026-11-27, ~4 days → expires ~12-01).
- [ ] Record at 1080p, browser window clean (no other tabs, no bookmarks bar
  with personal items), English narration or burned-in English subtitles.
- [ ] Upload to YouTube as **Public** (not Unlisted — the form needs a public
  link), early: processing can take hours. Deadline 2026-12-01 06:00 CST.

## What is NOT recorded yet (Day-3 status)

The script, shots and checklist above are done. The recording itself waits for
Day-4: it needs the real Firebase config (Kai's console step) + a real Chrome
render on a real machine. Do not record against the local heuristic stand-in —
the video must show Nano + cloud working, and judges may evaluate from the
video alone.
