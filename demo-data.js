/**
 * PhishLens — DEMO examples
 * -------------------------
 * Clearly labelled DEMO data. Each example is built from a documented
 * public phishing pattern or a real site type — DHL parcel-fee SMS scams,
 * PayPal typosquat emails, Telegram "free tokens" airdrop bots, survey
 * gift-card lures, and real domains (github.com, amazon.com, forms.gle).
 * No real person's message is copied, and no invented brand event is
 * claimed: the patterns are real, the messages themselves are illustrative.
 * Each example is clickable in the UI and loads into the checker.
 *
 * expected: the verdict the local heuristic stand-in should return.
 *   'phishing' | 'uncertain' | 'legitimate'
 */

export const DEMO_EXAMPLES = [
  {
    id: "demo-parcel-xyz",
    category: "phishing",
    expected: "phishing",
    title: "Fake parcel held at customs",
    source: "SMS (pattern based on widely reported DHL parcel-fee scams)",
    text: "📦 Your parcel is held at customs. Pay a $1.99 release fee now or it will be returned to sender: http://dhl-express-track.xyz/delivery?id=88412",
    why: "Borrows the DHL name on a .xyz domain that is not dhl.com, plus a small-fee lure and urgency.",
  },
  {
    id: "demo-paypal-lookalike",
    category: "phishing",
    expected: "phishing",
    title: "PayPal account “limited” — lookalike domain",
    source: "Email (pattern based on widely reported PayPal typosquat scams)",
    text: "Dear customer, your PayPal account has been limited. Verify your identity within 24 hours or it will be closed: https://paypa1-secure-login.com/verify?session=9f31a2",
    why: "paypa1 (digit 1 instead of l) is a typosquat; the message mentions PayPal but the link is not paypal.com.",
  },
  {
    id: "demo-github-release",
    category: "legitimate",
    expected: "legitimate",
    title: "GitHub release announcement",
    source: "Project newsletter (real site type: github.com release page)",
    text: "New release v2.4.1 of our project is out — see the changelog and download it here: https://github.com/facebook/react/releases/tag/v2.4.1",
    why: "The link is github.com, a well-known legitimate domain, with no pressure language.",
  },
  {
    id: "demo-bank-code",
    category: "legitimate",
    expected: "legitimate",
    title: "Bank verification code (no link)",
    source: "SMS (real site type: bank verification code, no link)",
    text: "Your verification code is 482913. It expires in 10 minutes. Never share this code with anyone.",
    why: "No link at all, and it carries the classic legitimate warning “never share this code”.",
  },
  {
    id: "demo-amazon-tracking",
    category: "legitimate",
    expected: "legitimate",
    title: "Amazon order tracking",
    source: "Email (real site type: amazon.com order tracking)",
    text: "Good news — your order #112-1234567-8901234 has shipped! Track it here: https://www.amazon.com/gp/your-account/order-details?orderID=112-1234567-8901234&ref=ppx_yo_dt_b_order_details_o00",
    why: "Long URL, but it is the real amazon.com domain — length alone is not a phishing signal.",
  },
  {
    id: "demo-bitly-promo",
    category: "ambiguous",
    expected: "uncertain",
    title: "Shortened link in a promo text",
    source: "SMS (pattern based on real shortened-link promo texts)",
    text: "Hi! Your 20% off code is ready: https://bit.ly/3xK9mQ2 — Shop now, offer ends Sunday.",
    why: "A URL shortener hides the real destination and the text pushes urgency — could be a real shop's campaign, or a mask. Worth a cloud check.",
  },
  {
    id: "demo-telegram-airdrop",
    category: "ambiguous",
    expected: "uncertain",
    title: "Telegram “free tokens” airdrop bot",
    source: "Telegram message (pattern based on widely reported airdrop scams)",
    text: "🚀 New airdrop! Claim your free 500 XYZ tokens now — limited spots, connect your wallet to claim: https://t.me/xyz_token_airdrop_bot?start=claim500",
    why: "A Telegram bot promising free tokens — real airdrops and fake claim bots use the same wording, and the link goes to a bot, not a verifiable project page. Worth a cloud check.",
  },
  {
    id: "demo-survey-giftcard",
    category: "ambiguous",
    expected: "uncertain",
    title: "Survey for a $10 gift card (Google Forms link)",
    source: "Email (pattern based on real survey-reward messages)",
    text: "Thanks for shopping with us! Take our 2-minute survey and get a $10 gift card: https://forms.gle/AbC123xYz — Offer ends today, don't miss out!",
    why: "Google Forms links are used by real surveys — and by scammers, because anyone can make one. The gift-card lure plus “ends today” pressure makes it worth a closer look.",
  },
];
