---
title: "Revenue-share protocol for AI tool creators — a vendor-neutral spec with a working CLI"
published: false
description: "Manifest format + HMAC-signed usage reports + payout calculation rules. 100% verification + payout fidelity on 30 samples, zero external calls."
tags: ai, opensource, programming, indiehacker
canonical_url: https://accuoa.github.io/tool-revshare/launch
---

A few months ago I shipped a small tool to an AI marketplace — one of the growing platforms that let you publish a skill or plugin and have it invoked by someone else's assistant. The tool got picked up. Within two weeks the dashboard was showing usage numbers I hadn't expected. Then a "revenue" column appeared next to the usage column, showing a dollar figure that was incrementing. I had no idea how it was calculated. There was no formula in the docs. There was no breakdown — just a number, updated daily, with no way to verify it was correct.

I went looking for the contract. Not a legal contract — I'd signed the platform's ToS. I meant the computational contract: the formula that maps usage events to a payout amount. Something I could run myself against the same data and arrive at the same number. It didn't exist. I filed a support request asking for the methodology. The reply said the earnings calculation was "proprietary." That was the moment I understood the gap wasn't a documentation problem. It was a structural one: creators have no standard way to declare their revenue terms, platforms have no standard way to report usage, and there's no shared math both sides can run independently.

I decided to write down what that contract should look like. A vendor-neutral manifest where the creator declares their rate and terms. A signed report format where the platform attests to the usage it observed. A payout calculation that anyone with the manifest, the report, and the shared secret can run and verify. `tool-revshare` is that spec, with a working CLI that demonstrates every piece.

## What's broken today

AI tool and skill marketplaces are proliferating. Anthropic Skills, the GPT Store, Cursor MCP extensions, custom tool registries — every platform that lets creators publish callable tools has had to answer the same question: how does the creator get paid? The answers vary enormously, and most of them share one structural flaw: the creator has no way to verify the number they see.

There is no standard manifest format. Each platform decides for itself what "revenue rate" means — per-call, per-token, per-session, revenue share from upstream billing — and those terms live in a ToS document, not a machine-readable file the creator controls. There is no portable signed report format. When a platform reports usage to a creator, the report is whatever the platform's dashboard shows: unstructured, unsigned, impossible to audit. There is no standard payout math. The formula that converts a usage event to a dollar amount is proprietary by default, which means every creator is trusting the platform's implementation without any way to check it.

The result is a system where creators ship tools, watch usage grow, and receive a number they have no mechanism to verify. That's not an earnings model — it's a faith-based arrangement.

## Why existing solutions fall short

**Stripe** handles payouts. It does not handle the upstream question of what each creator is owed before the payout is initiated. Stripe takes a source amount and routes it to an account. The calculation of what that amount should be happens somewhere in the platform's backend, invisibly, before Stripe ever sees a number.

**App Store / Play Store** commission models set a fixed percentage, published by the platform. But they're not portable — a developer cannot declare their own rate in a standard format that any compliant platform can read and execute. The creator is always downstream of whatever the store decides.

**RSS / Atom** set a useful precedent for cross-platform standards in adjacent space: a syndication format that any producer could emit and any consumer could read. No equivalent exists for AI tool revenue share. There is no open format that declares creator terms, no open format that attests to usage, and no open calculation that any party can reproduce independently.

## The proposal in plain English

`tool-revshare` specifies three things:

**Manifest format.** A `tool-revshare.json` file the creator controls, declaring revenue rate, billing unit, currency, minimum payout threshold, and reporting frequency. The creator ships this alongside the tool. Any compliant platform reads it instead of inventing its own terms.

**Signed report format.** When the platform reports a billing period, it produces a JSON document containing the usage count, gross revenue, and computed creator share, then signs the whole thing with HMAC-SHA256 using a shared secret. The signature covers a deep-canonical serialization — all object keys sorted recursively before hashing — so key insertion order cannot affect the hash. Tamper with any field after signing and the signature fails. The creator can verify the report offline, without calling any platform API.

**Payout calculation.** Given a verified report and the manifest, the payout amount is deterministic. Same inputs, same secret, same output every time. The reference CLI implements all four operations — `validate-manifest`, `sign-report`, `verify-report`, `compute-payout` — so creators can audit any platform's reported number against the spec's math.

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

If the platform's number doesn't match the CLI's output, one of them is wrong — and the creator now has evidence.

## The numbers

The benchmark runs 30 hand-built samples across three categories: 15 happy-path cases (normal manifests and valid signed reports), 10 edge cases (boundary revenue amounts, minimum-payout threshold crossing, currency passthrough with unusual codes, reports signed with shuffled key order), and 5 malformed inputs designed to surface parser and signature-verification failures.

The scorer checks two things per sample: signature verification result and payout amount. For happy-path and edge-case samples, signature must verify and payout must match the expected amount computed from the manifest's rate. For malformed samples, the operation must error with a non-zero exit and a useful message — a silent pass or a panic both count as failures.

The benchmark also asserts on network footprint: every outbound HTTP call made during a run is logged to `./logs/network.jsonl`, and the final assertion is that the log is empty. Live audit, not a mock.

```
[tool-revshare] running benchmark — 30 samples

  parsing samples...    30/30 OK
  scoring...            30/30 OK

FIDELITY:
  happy-path (15):  15/15 (100.0%)
  edge-case (10):   10/10 (100.0%)
  malformed (5):    5/5 errored cleanly (100.0%)

  total:                30/30 (100.0%)

NETWORK FOOTPRINT:
  external calls:  0
  audit log:       ./logs/network.jsonl

STATUS: Strong band
```

"Strong band" is the top classification. It requires 100% fidelity across all three categories, zero external calls, and three byte-identical runs. The 30-sample count is honest — not a massive corpus — but the methodology is: every sample is hand-built, every category is labeled, the output is deterministic, and you can reproduce it with nothing beyond `node`.

## Implementation details worth noting

**Deep-canonical JSON serialization.** Before HMAC, all object keys are sorted recursively — top-level and all nested objects. Both signer and verifier run the same sort before hashing, so key insertion order is irrelevant. The edge-case benchmark samples deliberately shuffle key order to verify this holds.

**Constant-time comparison.** Signature verification uses `crypto.timingSafeEqual` to prevent timing attacks on the HMAC comparison. Byte-by-byte comparison would leak information about how many bytes match; constant-time does not.

**No external crypto dependencies.** Node's built-in `crypto.createHmac` is everything the implementation needs.

**Pure structural pipeline.** No LLM. No network. The entire operation is: read files, compute HMAC, compare or output. Three back-to-back runs produce byte-identical output, verified via `diff`.

## What I want from you

**Try the CLI on a hypothetical tool you've built.** Run `validate-manifest` on a manifest you draft, then sign and verify a report against it. File an issue if the spec rules don't accommodate your billing model.

**Weigh in on the spec rules.** The manifest fields are written to be vendor-neutral, but they were drafted against the marketplaces I've observed. If you maintain a tool marketplace or have shipped a tool through one and the fields don't map cleanly to your model, I want to know where they break.

**Propose v0.2.** Most likely candidates: RSA or Ed25519 signatures (no shared secret required), streaming usage reports for high-volume tools, multi-currency support with exchange-rate attestation. If one fits a real need you have, open a discussion.

---

Code + format spec: [github.com/Accuoa/tool-revshare](https://github.com/Accuoa/tool-revshare)

Demo + landing: [accuoa.github.io/tool-revshare](https://accuoa.github.io/tool-revshare)
