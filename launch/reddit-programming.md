# r/programming post draft — tool-revshare

## Title

`I built a vendor-neutral revenue-share protocol for AI tool/skill marketplaces — manifest format + HMAC-signed reports + payout math, 100% verification fidelity on a 30-sample benchmark`

## Flair

`Tools` or `Open Source` (whatever applies at posting time).

## Body text

(Copy from "Hey r/programming," through "Happy to answer questions." into Reddit's editor as plain markdown — no code fence around it.)

Hey r/programming,

Every AI tool/skill marketplace I've looked at handles creator revenue share differently or not at all. Anthropic Skills, GPT Store, Cursor MCP marketplaces — none have a clear, portable, verifiable model. Creators ship a tool, watch it get used, and get an opaque dashboard number they can't audit.

I shipped a vendor-neutral spec to fix this. tool-revshare defines three things:

- **Manifest format** (`tool-revshare.json`) — creator declares revenue rate, unit, currency, minimum payout, reporting frequency
- **Signed report format** (`tool-revshare-report`) — platform sends usage + revenue, signed with HMAC-SHA256
- **Payout calculation** — anyone with manifest + signed report + shared secret can compute the creator's cut

Reference Node CLI implements all four operations:
- `validate-manifest` — schema check
- `sign-report` — platform-side, sign a monthly report
- `verify-report` — creator-side, verify the signature is correct
- `compute-payout` — given a verified report, compute the payout amount

Implementation details that might interest this sub:

- **Signatures use deep-canonical JSON** — sort all object keys recursively (top-level AND nested) before HMAC. Both signer and verifier produce identical hashes regardless of property insertion order. Tested with deliberately-shuffled key orders.
- **Constant-time comparison** via `crypto.timingSafeEqual` to prevent signature timing attacks.
- **No external crypto deps** — Node's built-in `crypto.createHmac` is all you need.
- **Pure structural pipeline** — no LLM, no network. Three back-to-back benchmark runs produce byte-identical output (verified via `diff`).
- **Zero external calls** — audit-fetch wrapper logs every outbound call; benchmark asserts the log is empty at end.

Benchmark numbers (30 hand-built samples: 15 happy + 10 edge + 5 malformed):
- Total fidelity: 30/30 (100%)
- External network calls: 0
- Three byte-identical runs

Code + format spec: github.com/Accuoa/tool-revshare
Demo + landing: accuoa.github.io/tool-revshare

What I want feedback on:
1. **The spec rules.** Do the manifest fields cover what your tool ecosystem needs? What's missing?
2. **Signature scheme.** HMAC-SHA256 is the only algorithm in v0.1. Worth supporting RSA / Ed25519 in v0.2?
3. **Minimum-payout semantics.** v0.1 is all-or-nothing (hold until ≥ minimum). Some marketplaces accrue net of minimum instead. Which is right?

Happy to answer questions.

## When to submit

Tuesday or Wednesday, US morning. r/programming peaks 10am–2pm ET. Avoid weekends and holidays.

## Engagement plan (first 2 hours)

- **T+0min:** Post submitted. Self-comment: "I'll be in the thread for the next 2 hours, AMA."
- **T+15min:** First comments arrive. Reply to all. Tone: technical, factual, generous, concede where wrong.
- **T+30-60min:** Expect "why not Stripe?" / "why not just use semver?" / "why HMAC and not JWT?" — answers in ARCHITECTURE.md and SPEC.md.
- **T+60-120min:** Engagement should peak. Keep replying.

## What to NOT do

- Don't reply with "thanks!" to compliments.
- Don't argue with negative feedback.
- Don't link to a sales page or pricing.
- Don't cross-post to r/AI or r/MachineLearning the same day (audience overlap with prior plans).
- Don't ask people to upvote.
- Don't post immediately before a US holiday.
