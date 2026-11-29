/**
 * PhishLens — Local heuristic pre-screener (STAND-IN)
 * ------------------------------------------------------
 * This is a LOCAL, offline, no-network, no-API-key heuristic check.
 * It is the stand-in engine until Gemini Nano (on-device) + cloud Gemini
 * are wired in via Firebase AI Logic (see ai.js).
 *
 * It returns a provisional verdict + a list of concrete signals so the app
 * is already demonstrably working end-to-end on day 1.
 *
 * Scoring: weighted points. >= 40 = likely phishing,
 * 20–39 = uncertain (needs cloud review), < 20 = likely legitimate.
 *
 * This module has no browser dependencies: it runs in Node too
 * (used by the self-check: `node test/check.mjs`).
 */

const KNOWN_BRANDS = [
  { name: "PayPal", domains: ["paypal.com"] },
  { name: "Amazon", domains: ["amazon.com", "amazon.co.uk", "amazon.de", "amazon.co.jp"] },
  { name: "Apple", domains: ["apple.com", "icloud.com"] },
  { name: "Microsoft", domains: ["microsoft.com", "live.com", "outlook.com", "office.com", "microsoftonline.com"] },
  { name: "Google", domains: ["google.com", "gmail.com", "youtube.com", "googleapis.com"] },
  { name: "Meta", domains: ["facebook.com", "instagram.com", "meta.com", "whatsapp.com"] },
  { name: "DHL", domains: ["dhl.com", "dhl.de"] },
  { name: "FedEx", domains: ["fedex.com"] },
  { name: "UPS", domains: ["ups.com"] },
  { name: "Chase", domains: ["chase.com", "jpmorganchase.com"] },
  { name: "Bank of America", domains: ["bankofamerica.com", "bofa.com"] },
  { name: "Binance", domains: ["binance.com", "binance.us"] },
  { name: "Coinbase", domains: ["coinbase.com"] },
  { name: "Netflix", domains: ["netflix.com"] },
  { name: "GitHub", domains: ["github.com"] },
  { name: "LinkedIn", domains: ["linkedin.com"] },
  { name: "X", domains: ["x.com", "twitter.com"] },
  { name: "eBay", domains: ["ebay.com"] },
  { name: "Walmart", domains: ["walmart.com"] },
  { name: "USPS", domains: ["usps.com"] },
];

const TRUSTED_DOMAINS = new Set([
  "github.com", "wikipedia.org", "google.com", "amazon.com", "apple.com",
  "microsoft.com", "paypal.com", "ups.com", "fedex.com", "dhl.com",
  "stackoverflow.com", "mozilla.org", "w3.org", "irs.gov", "gov.uk",
]);

const SUSPICIOUS_TLDS = new Set([
  "xyz", "top", "click", "zip", "mov", "tk", "buzz", "cam", "gq", "ml",
  "cf", "work", "fit", "rest", "quest", "link", "live", "online", "site",
]);

const URL_SHORTENERS = new Set([
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy",
  "shorturl.at", "ow.ly", "buff.ly", "rebrand.ly", "tiny.cc", "s.id",
  "shorte.st", "adf.ly", "bit.do",
]);

// Classic lookalike tricks: digit/letter swaps inside a known brand name.
const LOOKALIKE_MAP = {
  paypal: ["paypa1", "paypaI", "paypaI", "paypai", "paypal1", "pay-pal", "paypaal"],
  amazon: ["arnazon", "amaz0n", "amazom", "amazon1", "amazan"],
  apple: ["app1e", "apple1", "appl3", "appie"],
  google: ["goog1e", "goggle", "googel", "google1"],
  microsoft: ["micros0ft", "micorsoft", "microsoft1"],
  facebook: ["faceb00k", "facebook1", "facebok"],
  netflix: ["netf1ix", "netflix1", "netfl1x"],
  dhl: ["dh1", "dhl1"],
  binance: ["binance1", "binanse", "binace"],
  chase: ["chase1", "chse"],
};

// Words that phishers lean on. Each group adds points once (not per word).
const URGENCY_PATTERNS = [
  /urgent/i, /act now/i, /immediately/i, /within 24 hours/i, /expires (today|tonight|soon)/i,
  /last chance/i, /account (suspended|limited|locked|closed|frozen)/i, /verify (now|immediately|your)/i,
  /ends (today|tonight|sunday)/i, /before it expires/i, /limited time/i, /final (notice|warning)/i,
];
const PRIZE_PATTERNS = [
  /you (won|have won|win)/i, /congratulations/i, /free (iphone|gift|money|bitcoin|btc|prize)/i,
  /claim (your|now|it)/i, /giveaway/i, /lottery/i, /\$\d+ gift card/i, /double your/i,
];
const PARCEL_PAYMENT_PATTERNS = [
  /parcel (is )?(held|stuck|delayed)/i, /customs/i, /pay( a)? \$\d/i, /release fee/i,
  /delivery (failed|fee|charge)/i, /package (held|on hold)/i, /redeliver/i,
];
const CREDENTIAL_PATTERNS = [
  /confirm your (password|identity|account)/i, /enter your (password|login|credentials)/i,
  /reset your password/i, /sign in (to|and) verify/i, /update your (payment|billing|card)/i,
];
const CRYPTO_PATTERNS = [
  /\b(btc|bitcoin|eth|usdt|solana|token|airdrop|listing)\b/i, /send .* to (double|receive)/i,
  /wallet (connect|verify)/i,
];
const ANTI_PHISHING_PHRASES = [
  /never share (this|your|the) code/i, /we will never ask/i, /do not share/i,
];

function extractUrls(text) {
  const found = text.match(/https?:\/\/[^\s<>"'\)\]]+/gi) || [];
  const bare = text.match(/(?:^|[\s(])(?:www\.)[a-z0-9-]+\.[a-z]{2,}[^\s<>"'\)\]]*/gi) || [];
  const all = [...found];
  for (const b of bare) {
    const cleaned = b.trim().replace(/^\(/, "");
    if (!found.some((f) => f.includes(cleaned.replace(/^www\./, "")))) all.push("https://" + cleaned);
  }
  return [...new Set(all.map((u) => u.replace(/[.,;:!?]+$/, "")))];
}

function registrableDomain(host) {
  const parts = host.toLowerCase().split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  // naive eTLD+1: last two labels (good enough for a heuristic demo)
  return parts.slice(-2).join(".");
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1, d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  return d[m][n];
}

function brandMentioned(text) {
  // Match brand names as whole words in the message text only (URLs stripped),
  // so a stray letter inside a URL (e.g. the "x" in "example-deals" or
  // "bit.ly/3xK9mQ2") never counts as mentioning brand "X".
  const stripped = text.replace(/https?:\/\/[^\s<>"'\)\]]+/gi, " ");
  return KNOWN_BRANDS.filter((b) => {
    const name = b.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${name}\\b`, "i").test(stripped);
  });
}

/**
 * Run the local heuristic pre-screener.
 * @param {string} input - pasted link and/or message text
 * @returns {{ verdict: 'phishing'|'uncertain'|'legitimate',
 *             score: number, confidence: number,
 *             signals: Array<{label:string, detail:string, severity:'high'|'medium'|'low'}>,
 *             urls: string[], engine: 'local-heuristic' }}
 */
export function heuristicCheck(input) {
  const text = (input || "").trim();
  const signals = [];
  let score = 0;
  const add = (points, label, detail, severity) => {
    score += points;
    signals.push({ label, detail, severity });
  };

  const urls = extractUrls(text);

  // ---- URL-level signals -------------------------------------------------
  for (const raw of urls) {
    let url;
    try { url = new URL(raw); } catch { continue; }
    const host = url.hostname.toLowerCase();
    const regDomain = registrableDomain(host);
    const tld = host.split(".").pop();

    // Homograph / punycode
    if (/[^\x00-\x7F]/.test(host) || host.startsWith("xn--") || regDomain.includes("xn--")) {
      add(45, "Homograph / punycode domain", `Host "${host}" uses non-ASCII or punycode characters — a classic lookalike trick.`, "high");
    }

    // IP address as host
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
      add(40, "IP address instead of a domain", `Link points straight at ${host} — legitimate services use named domains.`, "high");
    }

    // URL shortener hides the real destination
    if (URL_SHORTENERS.has(regDomain) || URL_SHORTENERS.has(host)) {
      add(20, "URL shortener hides the destination", `${regDomain} masks where the link really goes.`, "medium");
    }

    // Suspicious TLD
    if (SUSPICIOUS_TLDS.has(tld)) {
      add(15, "High-risk top-level domain", `.${tld} is heavily abused by phishing kits.`, "medium");
    }

    // Plain http
    if (url.protocol === "http:") {
      add(10, "Not HTTPS", "The link uses plain http — data and credentials would travel unencrypted.", "low");
    }

    // "@" trick: userinfo hides the real host
    if (url.username) {
      add(25, "“@” trick in the URL", "Everything before @ is ignored — the real host is after it.", "high");
    }

    // Many subdomains
    const labels = host.split(".").length;
    if (labels >= 4) {
      add(10, "Unusually deep subdomain chain", `${host} has ${labels - 1} subdomain levels — often used to bury a brand name.`, "low");
    }

    // Very long URL with tracking-looking parameters
    if (raw.length > 100) {
      add(5, "Very long URL", "Long URLs with many parameters are used to hide the real destination.", "low");
    }

    // Referral / affiliate parameter on an unfamiliar domain
    if (/[?&](ref|referral|affiliate|invite|promo_code)=/i.test(raw) && !TRUSTED_DOMAINS.has(regDomain)) {
      add(10, "Referral parameter on an unfamiliar domain", "The link carries a referral/affiliate tag — common in both genuine shares and scam funnels.", "low");
    }

    // ---- Lookalike / brand-impersonation checks --------------------------
    // (brands shorter than 3 letters, e.g. "X", are skipped for substring
    // checks — a single letter appears inside too many innocent words.)
    const hostNoTld = host.replace(/\.[a-z]{2,}$/, "");
    const labelsNoTld = hostNoTld.split(".");
    for (const brand of KNOWN_BRANDS) {
      const brandKey = brand.name.toLowerCase();
      if (brandKey.length < 3) continue;
      // a) digit/letter-swap lookalike of the brand name
      const swaps = LOOKALIKE_MAP[brandKey] || [];
      if (swaps.some((s) => labelsNoTld.some((l) => l.includes(s)))) {
        add(40, `Lookalike of ${brand.name}`, `"${host}" is a near-miss spelling of ${brand.name} — a typosquat.`, "high");
        break;
      }
      // b) brand name embedded in a longer label on a different domain
      //    (e.g. dhl-express-track.xyz, paypal-secure-login.com)
      if (labelsNoTld.some((l) => l !== brandKey && l.includes(brandKey) && l.length > brandKey.length + 1)) {
        if (!brand.domains.includes(regDomain)) {
          add(40, `Brand name inside an unrelated domain`, `"${host}" borrows the ${brand.name} name but is not ${brand.domains[0]}.`, "high");
          break;
        }
      }
      // c) edit-distance-1 typosquat on the registrable domain
      const regNoTld = regDomain.replace(/\.[a-z]{2,}$/, "");
      if (levenshtein(regNoTld, brandKey) === 1 && regNoTld !== brandKey) {
        add(40, `Typosquat of ${brand.name}`, `"${regDomain}" is one character off ${brand.domains[0]}.`, "high");
        break;
      }
    }

    // Brand mentioned in the message but the link goes elsewhere
    const mentioned = brandMentioned(text);
    for (const brand of mentioned) {
      if (!brand.domains.includes(regDomain) && !TRUSTED_DOMAINS.has(regDomain)) {
        add(25, `${brand.name} mentioned, link goes elsewhere`, `Message talks about ${brand.name} but the link is ${regDomain}, not ${brand.domains[0]}.`, "high");
        break;
      }
    }

    // Trusted / known-good domain — strong negative signal
    if (TRUSTED_DOMAINS.has(regDomain)) {
      add(-20, "Link is a well-known legitimate domain", `${regDomain} is a widely used official domain.`, "low");
    }
    // Official domain matches a mentioned brand
    for (const brand of mentioned) {
      if (brand.domains.includes(regDomain)) {
        add(-30, `Official ${brand.name} domain`, `${regDomain} is the real ${brand.name} domain.`, "low");
        break;
      }
    }
  }

  // ---- Message-text signals ----------------------------------------------
  const countHits = (patterns) => patterns.filter((p) => p.test(text)).length;

  if (urls.length === 0) {
    add(0, "No link found", "No URL in the pasted text — checking the message wording only.", "low");
    signals.pop(); // informational only; keep the list focused
    score -= 0;
  }

  const urgency = countHits(URGENCY_PATTERNS);
  if (urgency) add(Math.min(urgency * 10, 20), "Urgency / pressure language", `${urgency} pressure phrase(s) found (“act now”, “account suspended”, “expires today”…). Scammers rush you so you don't think.`, urgency >= 2 ? "high" : "medium");

  if (countHits(PRIZE_PATTERNS)) add(15, "Prize / giveaway lure", "Promises of winnings, free gifts or “double your money” are a classic bait.", "medium");
  if (countHits(PARCEL_PAYMENT_PATTERNS)) add(10, "Parcel / payment lure", "Mentions a held parcel, customs, or a small fee to release something.", "medium");
  if (countHits(CREDENTIAL_PATTERNS)) add(15, "Asks for credentials or payment details", "Wants you to sign in, confirm a password, or update card details via the link.", "high");
  if (countHits(CRYPTO_PATTERNS) && urls.length && !TRUSTED_DOMAINS.has(registrableDomain(new URL(urls[0]).hostname))) {
    add(15, "Crypto / token pitch from an unfamiliar site", "Crypto giveaways and “new listings” from unknown domains are a top scam pattern.", "medium");
  }
  if (ANTI_PHISHING_PHRASES.some((p) => p.test(text))) {
    add(-15, "Contains anti-phishing wording", "Phrases like “never share this code” are how legitimate services warn you — phishers rarely include them.", "low");
  }

  // ---- Verdict ------------------------------------------------------------
  let verdict;
  if (score >= 40) verdict = "phishing";
  else if (score >= 20) verdict = "uncertain";
  else verdict = "legitimate";

  // Confidence: how far the score is from the nearest decision boundary.
  const confidence = verdict === "phishing"
    ? Math.min(95, 62 + Math.round((score - 40) * 0.8))
    : verdict === "uncertain"
      ? Math.max(45, 68 - Math.abs(score - 30))
      : Math.min(94, 70 + Math.round(Math.max(0, 20 - score) * 1.2));

  return { verdict, score, confidence, signals, urls, engine: "local-heuristic" };
}

export const VERDICT_LABELS = {
  phishing: "Likely phishing",
  uncertain: "Uncertain — needs a closer look",
  legitimate: "Likely legitimate",
};
