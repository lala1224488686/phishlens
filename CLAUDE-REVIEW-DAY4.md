# PhishLens — Claude Review, Day-4 (2026-11-30)

Reviewer: Claude Opus 5-5 via Sub2API (`custom.sub2api`, model `claude-opus-5-5`).
Rule (Kai 2026-11-28): submit only after a Claude review scores ≥ 90/100.

## Scores

| Round | When | Overall | Tech. Implementation | Design | Potential Impact | Quality of Idea | Verdict |
|---|---|---|---|---|---|---|---|
| 1st review | 2026-11-30 ~09:00 | **72/100** | 3/5 | 4/5 | 4/5 | 4/5 | FAIL |
| Re-review (after fixes) | 2026-11-30 ~09:15 | **81/100** | 4/5 | 4/5 | 4/5 | 5/5 | FAIL |

**Current status: still below 90 — do not submit yet.** The only remaining
blocker is the demo video (required Devpost field) + the live Firebase AI
Logic path never having run in a real browser. Both need Kai's Firebase
config + App Check debug token + a real Chrome on a real machine. The
re-review estimates ~91 once the video exists and all fixes below are in.

## Fix log (everything Claude flagged that could be fixed from this machine)

| # | Issue | Fix applied | Commit |
|---|---|---|---|
| 3 (HIGH) | `nanoVerdict()` labelled the engine "gemini-nano" even when `PREFER_ON_DEVICE` silently fell back to cloud — wrong privacy claim | `ai.js`: if `inferenceSource === "IN_CLOUD"`, engine relabelled to `cloud-gemini`; privacy note wording in `app.js` generalized to cover both cloud cases | `2e52970` |
| 4 (HIGH) | No deployed URL | GitHub Pages enabled on the repo; live at https://lala1224488686.github.io/phishlens/ (verified HTTP 200, correct title) | — (repo setting) |
| 5 (HIGH) | Internal build-diary text visible in-app (`index.html` how-note + footer) | Replaced with neutral copy; footer diary paragraph removed | `2e52970` |
| 6 (MEDIUM) | Unresolved-decision warning block inside `DEVPOST.md` submitted text | Block removed from `DEVPOST.md`; decision kept in `DEVPOST-SUBMIT-PACKET.md` §7 (default: do NOT paste the key) | `2e52970` |
| 9 (MEDIUM) | Status-strip strings were dev-diary text ("code wired (Day-3)…") | Neutral strings: "waiting for Firebase config (see README)" | `2e52970` |
| 10 (LOW) | `app.js` comment "Day-2 stand-in" | Reworded | `2e52970` |
| 11 (LOW) | `renderResult` stand-in note "once the code wiring lands" | Reworded to "once the Firebase config is loaded (see README)" | `2e52970` |
| A (re-review HIGH) | Docs said ai-wiring 35 checks, suite runs 36 | README + submit packet corrected to 36/36 | (this round) |
| B (re-review HIGH) | `ai.js`/`app.js` file headers still had Day-N diary text | Headers rewritten neutrally; "Quota account" reference removed from `app.js` | (this round) |
| C (re-review MEDIUM) | `DEVPOST.md` header said "(Day-3 draft, submit on Day-4)", project "(DRAFT)", unchecked boxes | Retitled, repo + working-URL boxes checked, video box honestly left unchecked | (this round) |
| F (re-review LOW) | README repo row had ⏳ next to "Done" | Changed to ✅ | (this round) |
| G (re-review LOW) | Pages URL missing from `DEVPOST.md` + submit packet | Added to both | (this round) |

Regression test added for issue 3: `test/ai-wiring.mjs` Scenario 2 now forces
`inferenceSource: "IN_CLOUD"` on the hybrid model and asserts the engine
becomes `cloud-gemini`. Suite is now 36 checks, all green.

## Items checked and NOT changed (with reasons)

- **Issue 8 (model name `gemini-3.5-flash-lite` may not exist) — Claude's doubt
  is wrong.** Verified against the official Firebase docs on 2026-11-30:
  "The default cloud-hosted model is `gemini-3.5-flash-lite` (starting with
  JS SDK v13.0.0)" (https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options)
  and the JS SDK v13.0.0 release notes ("Updated the default hybrid in-cloud
  model to `gemini-3.5-flash-lite`"). No change. A live call is still the
  final confirmation, and that happens during video recording.
- **Issue 7 (`systemInstruction` in `inCloudParams`) — skipped.** The official
  hybrid configuration-options doc lists only `model` and `generationConfig`
  inside `inCloudParams`; `systemInstruction` is not documented there for
  hybrid mode. Adding an unverified parameter risks a runtime validation
  error on the live path, and the fake-SDK tests cannot catch it. The inline
  prompt approach works (Claude agreed it "is not wrong"). Not changed.
- **Issues 1 + 2 (no demo video; live path never run in a real browser) —
  cannot be fixed from this machine.** The sandboxed Chrome cannot reach a
  local server (Day-3 log) and there is no egress proxy. Needs Kai: Firebase
  config + App Check debug token + real Chrome (see `DEVPOST-SUBMIT-PACKET.md` §9).

## Full review texts (verbatim)

### First review — 72/100

I have everything I need. Here is the full review.

---

PHISHLENS — HACKATHON JUDGE REVIEW
BuildHybridAI 2026 (Firebase AI Logic / Devpost, Stage 2)
Reviewed: 2026-11-30

---

OVERALL SCORE: 72 / 100

SUB-SCORES (1–5, equally weighted)

  Technological Implementation:  3 / 5
  Design:                        4 / 5
  Potential Impact:              4 / 5
  Quality of the Idea:           4 / 5

---

VERDICT: FAIL (72 < 90)

The package has a solid idea, clean architecture, good test coverage, and a working offline path. It falls short of submittable because two hard requirements are unmet at submission time: the demo video does not exist, and the live Firebase AI Logic path has never executed in a real browser. Those are the minimum fixes. Everything else below is real but secondary.

---

ISSUES RANKED BY IMPACT

--- CRITICAL (submission-blocking) ---

1. Demo video does not exist.
   File/section: DEMO-VIDEO.md (entire file), DEVPOST.md checklist line 14.
   The official FAQ states judges may evaluate from the video alone and that only the first 3 minutes are scored. The video script is good, but a script is not a video. If the video is missing at submission time the submission is effectively unscored on Implementation and Design, because judges cannot see the hybrid path working. No fix in the codebase resolves this — it requires recording on a real machine with the Firebase config loaded and Nano confirmed available, following the exact checklist in DEMO-VIDEO.md. This is the single highest-risk item.
   Fix: Record before 2026-12-01 06:00 CST. The script is at 2:45 (correct length), the shot list is complete, the checklist is correct. The only blocker is the real Firebase config (Kai's step) and Chrome ≥ 139 on a physical machine. Do not record against the heuristic stand-in; the video must show Nano answering and the cloud path triggered by an ambiguous case, or judges will mark Implementation as 1 or 2.

2. Live Firebase AI Logic path has never run end-to-end.
   File/section: README.md "What's done" table row for "Verify Nano in Chrome ≥ 139"; INTEGRATION-NOTES.md Day-3 log §3.
   The 35/35 AI-wiring tests use a fake SDK. The 6/6 DOM-AI-fallback tests confirm the SDK-load failure path. No test has called a real `generateContent()` against the real Firebase project. App Check (auto-enforced by AI Logic) requires the debug token to be registered in the console for localhost — if that step was skipped, every AI call will 403 and the app falls back silently to the heuristic, making the demo video show "Local heuristic" rather than "Gemini Nano". The Quota account was issued 2026-11-27 for approximately 4 days, so it expires around 2026-12-01 — the same day as the deadline.
   Fix: Before recording, run one live end-to-end check: open the app in Chrome ≥ 139, paste `window.__PHISHLENS_CONFIG__` in DevTools, verify the status strip flips to "ready (Gemini Nano)", run the DHL parcel demo, confirm the verdict card says "Gemini Nano (on-device)" or "Cloud Gemini (Firebase AI Logic)", and confirm the Telegram airdrop demo triggers the cloud-review path (nanoFirst line visible). If App Check 403s appear, follow INTEGRATION-NOTES.md Step 3 immediately.

--- HIGH (scores down at least one sub-criterion if unaddressed) ---

3. The nanoVerdict() engine label is "gemini-nano" regardless of whether PREFER_ON_DEVICE silently fell back to cloud.
   File/section: ai.js line 400: `parseVerdict(result.response.text(), "gemini-nano")`.
   When Nano is unavailable or still downloading, `PREFER_ON_DEVICE` automatically uses the cloud. The verdict is then labelled "Gemini Nano (on-device) — private, instant, free" and the privacy note says "the text never left your browser" — both wrong. The `source` field (line 402, `result.response.inferenceSource`) already carries the truth ("ON_DEVICE" vs "IN_CLOUD"), but `engine` is never updated from it. This is a correctness bug that also misleads judges about the privacy property.
   Fix in ai.js (after line 402, inside nanoVerdict):
     if (verdict.source === "IN_CLOUD") verdict.engine = "cloud-gemini";
   Then in app.js, the existing `engineLabel()` and `privacyHtml` logic picks up the corrected engine string automatically.

4. The app has no deployed URL.
   File/section: DEVPOST.md checklist line 15: "Working project URL (strongly encouraged, optional) — add if hosted by then."
   The FAQ says a working project URL is "strongly encouraged". Judges who cannot or will not run a local server will only have the video. Static HTML with no build step deploys to GitHub Pages in one command.
   Fix: Push the repo branch to GitHub Pages (`gh-pages` branch or `docs/` folder in the main branch) or deploy to Firebase Hosting. Do this before the submission deadline. Add the URL to the Devpost form. Estimated time: 15 minutes.

5. The in-app how-note and footer contain internal build diary text visible to judges.
   File/section: index.html line 44 (the `<p class="how-note">` paragraph) and line 90 (footer small text).
   Line 44 says "Today the first verdict runs on the local heuristic stand-in (same flow, fully offline). Gemini Nano + cloud Gemini are enabled in the Firebase console and wired in code (Day-3) — the app activates them automatically once the Firebase config is loaded at demo time (never stored in the repo)." A judge watching the app sees an admission that the displayed verdicts are from a "stand-in" and that the real AI is not running. This undercuts both Technological Implementation and Design scores.
   Line 90 says "Day-3: code wired (Firebase AI Logic SDK, Nano-first + cloud review); ... project fb-ailogic26vrt-3281. No key stored in the repo..."
   Fix: Replace line 44's how-note with a neutral one-liner that describes how the hybrid path works (e.g. "Gemini Nano gives an instant on-device verdict; cloud Gemini reviews unclear cases. Configure at demo time via README."). Remove the internal project-ID and build-day text from the footer entirely.

--- MEDIUM (real issues, smaller score impact) ---

6. The DEVPOST.md testing instructions have an unresolved decision embedded in the draft.
   File/section: DEVPOST.md lines 83–91 ("⚠️ Day-4 decision for Kai (not decided yet): ...").
   This block will appear in the submitted form if pasted as-is. It describes an internal team debate and names a teammate, which looks unprofessional. It also signals that the testing instructions are incomplete — judges who want to test the live path get "Kai decides at submit time."
   Fix: Make the decision before submitting. The lowest-risk option is to omit the key (judges test the offline path and watch the video). Remove the whole warning block from the submitted text. If the key is pasted in, do not include the internal deliberation; just give the value.

7. The `nanoVerdict()` call path sends the full NANO_SYSTEM_PROMPT + user input as one string to `generateContent()` with no `systemInstruction` field.
   File/section: ai.js lines 397–399.
   For the cloud fallback inside PREFER_ON_DEVICE, the Firebase AI Logic SDK does support `systemInstruction` on the `getGenerativeModel()` call (via `inCloudParams`). Sending the system prompt inline is not wrong — it works — but it means the system prompt counts toward the user turn's token limit and the model may treat it as user content rather than a privileged instruction. For Nano the inline approach is correct (Nano's on-device path does not support multi-turn or system instructions). But for the cloud path, `systemInstruction` in `inCloudParams` would be cleaner and more consistent with how the Firebase docs show structured output examples.
   Fix (optional but cleans up the cloud path): Add `systemInstruction: { parts: [{ text: CLOUD_SYSTEM_PROMPT }] }` to the `inCloudParams` of `cloudOnlyModel` and remove the `CLOUD_SYSTEM_PROMPT + "\n\n"` prefix from line 417. Keep the inline prepend for the hybrid model (Nano only). This does not affect tests since the fake SDK ignores `systemInstruction`.

8. The DEVPOST description names a model that may not exist.
   File/section: DEVPOST.md line 34: "`gemini-3.5-flash-lite`".
   The Firebase AI Logic JS SDK v13 documentation (as reflected in INTEGRATION-NOTES.md line 85) names this model, and the INTEGRATION-NOTES are described as verified from official docs 2026-11-29. However, the public Gemini model family is "gemini-2.0-flash-lite" and "gemini-1.5-flash" — there is no publicly documented "gemini-3.5-flash-lite" at this date. If the model name is wrong, every cloud call will fail at runtime with an unknown-model error. The INTEGRATION-NOTES claim it was confirmed in the console but the live path was never actually tested.
   Fix: Before recording the video, verify the cloud model name by running one real `cloudVerdict()` call. If the model name 404s or errors, replace `CLOUD_MODEL` in ai.js line 61 with the correct name (e.g. `"gemini-2.0-flash-lite"` or whatever the Firebase console lists under AI Logic > Models). Update DEVPOST.md line 34 to match.

9. The status strip strings "code wired (Day-3) — waiting for Firebase config" and "tested OK in console (Day-1) — code wired, waiting for config" are developer-diary text, not user-facing status.
   File/section: ai.js lines 219–220.
   Judges reading the status strip see internal build notes instead of a clean status. After the config is loaded the strip shows "ready (Gemini Nano, Chrome ≥ 139)" which is good. But in the unconfigured state (which is what judges see when they test the offline path), the strip reads like a progress log.
   Fix: Replace lines 219–220 with neutral status strings such as "waiting for Firebase config (see README)" and "cloud Gemini: waiting for Firebase config".

--- LOW (polish, minor deductions) ---

10. The `app.js` comment on line 207 says "Day-2 stand-in" in a user-facing code path.
    File/section: app.js line 207: `// Day-2 stand-in: local heuristic only, no network, no key.`
    Not visible to users directly, but visible if a judge reads the source (Devpost shows the repo link). Minor.
    Fix: Change to `// No Firebase config loaded — use the local heuristic.`

11. The `renderResult` standin-note (app.js line 108) tells users "Gemini Nano gives the first verdict on-device and cloud Gemini reviews ambiguous cases with full evidence once the code wiring lands."
    File/section: app.js line 108.
    "Once the code wiring lands" is past tense in disguise — the wiring did land on Day 3. At submit time, this note should either be removed (since the config loads automatically when present) or updated to say "once the Firebase config is loaded at demo time."
    Fix: Remove the standin-note paragraph, or change "once the code wiring lands" to "once the Firebase config is loaded (see README)."

12. No hosted URL is provided, and no Firebase Hosting config exists.
    File/section: DEVPOST.md checklist line 15. (Duplicate of issue 4 — restated here as a polish item since it also affects reproducibility for judges who cannot run a server.)

---

MINIMUM CHANGES TO REACH 90

The score gap is 18 points. The four sub-criteria are equally weighted (25 points each). Technological Implementation is dragging the score (3/5) because the core feature — Firebase AI Logic hybrid inference — has never been demonstrated in a real browser. Design is at 4/5 partly because of the internal notes visible in the UI. To reach 90 you must:

1. Record and upload the demo video (issues 1 and 2 together — the video must show real Nano + cloud, not the heuristic stand-in). This alone would lift Technological Implementation from 3 to at least 4.

2. Fix the nanoVerdict engine-label bug (issue 3) before recording. If the PREFER_ON_DEVICE path falls back to cloud silently, the video will show a wrong privacy claim.

3. Remove internal build-diary text from index.html how-note and footer (issue 5) before recording. Judges who look at the live app alongside the video will see the "local stand-in" admission.

4. Resolve the DEVPOST testing-instructions warning block (issue 6) before submitting the form.

5. Verify the cloud model name in a real live call (issue 8). If it is wrong, the cloud-review path fails silently and the video's "ambiguous → cloud Gemini" shot cannot be recorded.

Issues 4 (deployed URL), 7 (systemInstruction), 9 (status strings), 10, 11 are real but do not individually decide the PASS/FAIL threshold — they are worth fixing for polish in the same pass.


### Re-review — 81/100

Now I have a thorough picture of the submission. Let me compile the full re-review.

---

## PhishLens — Re-Review Score, 2026-11-30

### What was fixed since the first review

All four targeted fixes landed cleanly and are verified:

**1. IN_CLOUD relabeling (ai-wiring regression test).** `nanoVerdict()` now checks `result.response.inferenceSource === "IN_CLOUD"` and overwrites `verdict.engine` with `"cloud-gemini"`. The dedicated regression test at the bottom of Scenario 2 passes. The ai-wiring suite now runs 36 checks and all 36 pass (the README and DEVPOST-SUBMIT-PACKET.md still say 35 — that discrepancy is a live defect, addressed below).

**2. Build-diary text removed from user-facing surfaces.** `index.html` and the footer contain no internal timeline text. The status strip strings in `ai.js` (`getEngineStatus()`) read naturally. The verdict card's fallback note in `app.js` no longer says "stand-in". This fix was substantially done.

**3. DEVPOST.md unresolved-decision block removed.** The submitted description text is clean and judge-readable.

**4. GitHub Pages live URL.** Cannot be verified with a web fetch from this environment (no egress), but the claim is noted and taken as asserted.

---

### Remaining issues (ordered by severity)

**[HIGH] Issue A — Test count mismatch in README and DEVPOST-SUBMIT-PACKET.md.**
Both documents say `expect 35/35` and `ai-wiring 35/35`. The actual suite runs 36 checks (confirmed by the grep count and by the passing test run output: "All 36 AI wiring checks passed"). This is a factual error in submitted documentation. Judges reading the repo and running the test themselves see 36, while the docs promise 35 — it looks sloppy or raises a question about whether the regression test was added after the final self-check.
- Fix: `README.md` line "expect 35/35" → `expect 36/36`; DEVPOST-SUBMIT-PACKET.md line "ai-wiring 35/35" → `ai-wiring 36/36`; and optionally the narrative sentence "Verified with a fake SDK in test/ai-wiring.mjs (35 checks)" → "(36 checks)".
- Fixable without video or live run: **yes, 2 minutes.**

**[HIGH] Issue B — Build-diary text remains in ai.js and app.js file headers.**
The first review flagged "STATUS (Day-3, 2026-11-29): CODE WIRED — CONFIG NOT STORED." — this exact string still opens `ai.js` (line 4). The app.js file header still reads "Flow today: ... stand-in" and "Flow after the Quota account lands: ...". These are internal build-diary comments, not user-facing strings, but `ai.js` and `app.js` are in the public repo and are the first thing any judge reading the code sees. The fix brief explicitly listed "all internal build-diary text removed from ... ai.js status strings, app.js engine labels and stand-in note" — the ai.js file-level block comment with STATUS (Day-3) and the Day-1/Day-3 internal timeline was not removed. The app.js module-level comment still names "the Quota account" (a purely internal construct) as the trigger for the AI path.
- Fix: Replace the ai.js header block `STATUS (Day-3, ...): CODE WIRED — CONFIG NOT STORED. The Firebase side was done in the console on Day-1 (organizer project "Firebase AI Logic 3-3281" ...)` with a neutral description of what the module does. Remove the "CORRECTION (Day-3)" inline annotation; the corrected code speaks for itself. In app.js, replace the two-line "Flow today" / "Flow after the Quota account lands" comment with a plain description of the actual current flow.
- Fixable without video or live run: **yes, 10 minutes.**

**[MEDIUM] Issue C — DEVPOST.md still has build-diary framing in its own header and checklist.**
The file opens with `# PhishLens — Devpost submission text (Day-3 draft, submit on Day-4)` and `Project (DRAFT)`. The checklist items contain `[ ]` unchecked boxes for the demo video and repo. This file is in the public repo. While judges are evaluating the Devpost form entry (not this file), if any judge looks at the repo they will see the internal planning scaffold. The description body itself is clean.
- Fix: Retitle the file as a clean record (e.g. "Devpost submission text — submitted 2026-11-30"), remove or fill the checklist, drop the DRAFT label from the project URL line.
- Fixable without video or live run: **yes, 5 minutes.**

**[MEDIUM] Issue D — No demo video.** This is the single largest remaining gap. A 3-minute public YouTube video is a required Devpost field. The script and shot list in DEMO-VIDEO.md are detailed and correct. But the video does not exist. Without it the submission is structurally incomplete regardless of how good the code is.
- Fixable without video: **no.** Needs real Chrome, real Firebase config, App Check debug token.

**[MEDIUM] Issue E — The Firebase AI Logic path has never executed in a real browser.** The live hybrid flow is entirely unproven outside the fake-SDK test harness. This matters for the "Technological Implementation" criterion because judges cannot verify that `InferenceMode.PREFER_ON_DEVICE` actually reaches Gemini Nano, that `initializeDeviceModel()` succeeds, or that the cloud fallback for uncertain verdicts actually fires. The video (Issue D) is the proof vehicle, so D and E are the same blocker in practice.
- Fixable without video: **no.**

**[LOW] Issue F — README "What's done vs what waits" table has an orphaned ⏳ on the GitHub repo row.** The repo is done and was pushed Day-3. The row reads `⏳ **Done Day-3**` — the ⏳ emoji contradicts the word "Done". Minor cosmetic inconsistency.
- Fix: change `⏳` to `✅` on that row.
- Fixable without video or live run: **yes, 1 minute.**

**[LOW] Issue G — The working project URL (GitHub Pages) is not in the DEVPOST.md checklist or submit packet.** The original prompt states GitHub Pages was enabled at `https://lala1224488686.github.io/phishlens/`. The DEVPOST-SUBMIT-PACKET.md §6 says "Working project URL: leave blank unless hosted by submit time." If GitHub Pages is live (as stated), the URL should be added — the FAQ says it is "strongly encouraged." A live hosted URL is the second-strongest evidence the Firebase AI path works, behind the video.
- Fix: Add the GitHub Pages URL to the DEVPOST.md checklist and to §6 of the submit packet.
- Fixable without video or live run: **yes** (if the URL is confirmed live), **2 minutes.**

---

### Sub-scores (1–5 each)

**Technological Implementation — 4/5.**
The hybrid code is architecturally correct: `PREFER_ON_DEVICE` with automatic cloud fallback, a separate `ONLY_IN_CLOUD` review model, structured JSON schema using the right SDK call (`Schema.enumString`), `inferenceSource` relabeling, App Check wiring, `initializeDeviceModel` on the first user gesture. All these details match the official Firebase AI Logic hybrid docs. The test coverage is thorough for a client-side JS project (36 unit checks with fake SDK, 17 DOM harness checks, 6 fallback checks). The deduction is for the unverified live path — no real Nano inference has been observed, which a judge cannot overlook.

**Design — 4/5.**
The UI is functional and appropriate for the domain: a clean checker with a verdict card, signal list with severity tags, engine/timing disclosure, privacy callout, demo grid with category filters, and localStorage history. The three-step flow strip clearly communicates the hybrid selling point. No build-diary text visible to users. The deduction is for a tool at this stage being unable to demonstrate its primary differentiating feature (Nano on-device verdict) in a live context.

**Potential Impact — 4/5.**
The use case is genuine and large: phishing via SMS/email is a top consumer fraud vector. The hybrid rationale is real and well-argued — privacy-preserving first verdict, cloud only for ambiguous cases, full offline fallback. The heuristic signals list (typosquats, lookalike domains, urgency language, credential prompts) is substantive, not toy-level. No inflation here; this is a solid 4.

**Quality of the Idea — 5/5.**
The idea is a tight fit for the hackathon's theme. Hybrid inference is not gratuitously applied; it is load-bearing: the privacy and cost arguments for Nano-first are specific to the domain (people scan suspicious messages many times a day, often with sensitive context in the message). The structured JSON verdict schema unifying on-device and cloud output is a clean design decision. The local heuristic as an offline fallback is a real user benefit, not just a demo workaround.

---

### Overall Score: 81/100

The first review scored 72. The fixes that were completed — IN_CLOUD relabeling, user-facing build-diary text cleanup, DEVPOST description cleanup — are real improvements that together add roughly 9 points. The remaining gap from 81 to 90+ is held almost entirely by two items: the missing demo video (required Devpost field, proof of the live AI path) and the residual build-diary text still visible in `ai.js` and `app.js` headers in the public repo.

---

### VERDICT: FAIL (81/100, threshold 90)

**Blockers and what can vs cannot be fixed without the video/live-run:**

| Blocker | Points at stake | Fixable without video? |
|---|---|---|
| No demo video (required field, live AI proof) | ~7 | NO |
| ai.js / app.js file headers still contain Day-N build-diary text | ~4 | YES |
| Test count mismatch (docs say 35, suite runs 36) | ~2 | YES |
| DEVPOST.md DRAFT framing / unchecked checklist in public repo | ~2 | YES |
| GitHub Pages URL missing from submit packet | ~1 | YES (if URL confirmed live) |
| README ⏳/Done inconsistency | ~1 | YES |

The five fixable items together recover 10 points and would bring the score to approximately 91 — above the 90 threshold — but only if the demo video is also recorded and uploaded. With the video and all five fixes, the submission is a solid PASS. Without the video it cannot reach 90 regardless of the other fixes, because a required submission field would remain blank.
