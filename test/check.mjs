/**
 * PhishLens self-check — runs every demo example through the local
 * heuristic pre-screener and verifies the verdict lands in the expected
 * bucket. Run: `node test/check.mjs` from the phishlens/ folder.
 * Exits non-zero if any example is misclassified.
 */
import { heuristicCheck } from "../heuristics.js";
import { DEMO_EXAMPLES } from "../demo-data.js";

let failures = 0;
for (const d of DEMO_EXAMPLES) {
  const r = heuristicCheck(d.text);
  const ok = r.verdict === d.expected;
  if (!ok) failures++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${d.id.padEnd(24)} expected=${d.expected.padEnd(11)} got=${r.verdict.padEnd(11)} score=${String(r.score).padStart(4)} conf=${r.confidence}% signals=${r.signals.length}`,
  );
  if (!ok) {
    console.log("       signals:", r.signals.map((s) => `${s.severity}:${s.label}`).join(" | "));
  }
}
console.log(failures === 0
  ? `\nAll ${DEMO_EXAMPLES.length} demo examples classified as expected.`
  : `\n${failures} example(s) misclassified.`);
process.exit(failures === 0 ? 0 : 1);
