# REPO NOTE — GitHub repo created Day-3 (2026-11-29)

- **Repo:** https://github.com/lala1224488686/phishlens (public)
- **License:** Apache 2.0 (the BuildHybridAI FAQ prefers Apache; any open-source
  license works — LICENSE file is in the repo root and visible in About).
- **Created:** 2026-11-29 (Day-3), together with the Firebase code wiring, per
  the original Day-1 plan. Pushed from the local folder on the same day.
- **Secrets rule (standing):** the Firebase web API key / firebaseConfig value
  lives ONLY in the Firebase console and is NEVER committed. The app loads it
  at runtime from outside the repo (`window.__PHISHLENS_CONFIG__` paste at
  demo time, or `../phishlens-config.json` next to the repo folder). A
  `.gitignore` refuses `phishlens-config.json`, `firebase-config*.json`,
  `*.local.json` and `.env*`. Before every push, grep for `AIza` — the only
  allowed hits are the clearly-fake test values in `test/*.mjs`
  (`AIzaTEST-FAKE-KEY-FOR-TESTS-ONLY`).

History: the repo was deliberately NOT created on Day-1 (2026-11-27) — the
plan was to create it together with the Firebase project setup once the
BuildHybridAI Quota account email landed. The Quota account arrived
2026-11-27 13:23; the console wiring was done the same day; the code wiring
and repo creation both landed on Day-3 (2026-11-29).
