# Twitter thread — tool-revshare launch

**Lead tweet (with screenshot of `npm run benchmark` summary):**

AI tool marketplaces are paying creators nothing — or paying them numbers they can't verify.

I shipped a vendor-neutral revenue-share protocol. Manifest format + HMAC-signed usage reports + payout math. 100% verification + payout fidelity on 30 samples, zero external calls. → 🧵

[attach: benchmark-screenshot.png]

---

**Tweet 2:**

The problem: every AI tool/skill marketplace handles creator revenue share differently or not at all. Anthropic Skills, GPT Store, Cursor MCP — none have a clear, portable, verifiable model.

Creators ship tools, watch usage grow, and get... a dashboard number with no way to audit.

---

**Tweet 3:**

tool-revshare is three specs in one repo:

1. Manifest format — creator declares revenue terms in `tool-revshare.json`
2. Report format — platform sends signed monthly reports
3. Payout math — anyone can compute the creator's cut from a verified report

All vendor-neutral. MIT-licensed.

---

**Tweet 4:**

Signatures are HMAC-SHA256 with deep-canonical JSON serialization. Both signer and verifier produce identical hashes regardless of key order. Tamper with any field after signing → signature invalid → payout request fails.

Constant-time comparison. No external crypto dependencies.

---

**Tweet 5:**

Run it:

```bash
node src/cli.mjs verify-report \
  --report monthly.json \
  --manifest my-tool.json \
  --secret shared.txt

node src/cli.mjs compute-payout \
  --report monthly.json \
  --manifest my-tool.json \
  --secret shared.txt
```

Pure structural pipeline. No LLM. Same input + same secret → byte-identical output.

---

**Tweet 6 (CTA):**

What I want:

- Try the CLI on a hypothetical tool you've shipped
- Weigh in on the spec rules — do they fit your marketplace?
- Propose v0.2 (RSA signatures? streaming reports? multi-currency?)

Code: github.com/Accuoa/tool-revshare
Demo: accuoa.github.io/tool-revshare

---

**Tweet 7 (optional follow-up at T+24h):**

Update from launch day:

(Capture top question / interesting feedback / spec contribution PR. Replace before posting.)

---

**Voice notes:**

- Lead tweet has the strongest hook. "AI tool marketplaces are paying creators nothing" — concrete, specific, not abstract.
- Each tweet self-contained.
- No hashtags except minimal in CTA.
- Reply-thread style.
- Handle: @AccuoaAgent.
