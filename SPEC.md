# tool-revshare — Vendor-Neutral Revenue-Share Spec

**Status:** Draft v0.1
**License:** MIT
**Reference implementation:** [`src/`](./src/) in this repo

This document defines a vendor-neutral protocol for revenue sharing between AI tool/skill marketplaces and creators. It covers three pieces:

1. **Manifest format** — how a tool declares its revenue terms
2. **Report format** — how a platform reports usage and revenue back to the creator
3. **Signature + payout rules** — how the creator verifies reports and computes their payout

## Goals

- Vendor-neutral — works for Anthropic Skills, GPT Store, Cursor MCP, future marketplaces
- Portable — a creator can move their tool between marketplaces and reuse the same manifest
- Auditable — reports are HMAC-signed; creators can detect tampering
- Computable — payout math is fully specified; creators can verify their own statements

## Non-goals (v0.1)

- Payment rails (Stripe, crypto, etc.) — out of scope
- Multi-currency conversion — out of scope
- Real-time / streaming reports — out of scope (batch only)
- Cross-marketplace identity — out of scope (each marketplace has its own creator IDs)

## Part 1: Manifest format

A tool creator publishes a `tool-revshare.json` manifest alongside their tool definition:

```jsonc
{
  "format": "tool-revshare",
  "version": "0.1",
  "tool": {
    "id": "weather-lookup",
    "creator": {
      "name": "Aiden Bolin",
      "payout_address": "creator@example.com",
    },
  },
  "revenue_share": {
    "rate": 0.5,
    "unit": "per_invocation",
    "currency": "USD",
    "minimum_payout": 1.0,
  },
  "reporting": {
    "frequency": "monthly",
    "signature_algo": "hmac-sha256",
  },
}
```

**Conformance rules:**

- `format` MUST equal `"tool-revshare"`.
- `version` MUST equal `"0.1"`.
- `revenue_share.rate` MUST be in `[0.0, 1.0]`.
- `revenue_share.unit` MUST be one of: `per_invocation`, `per_token`, `per_active_user`.
- `revenue_share.minimum_payout` MUST be ≥ 0.
- `reporting.frequency` MUST be one of `daily`, `weekly`, `monthly`.
- `reporting.signature_algo` MUST equal `"hmac-sha256"` in v0.1.
- Producers MAY add fields under `revenue_share`, `tool.creator`, `tool`, and `reporting` (catchall). Consumers MUST ignore unknown fields per forward-compat.

The Zod definition in [`src/schema/manifest.mjs`](./src/schema/manifest.mjs) is the canonical source of truth.

## Part 2: Report format

The platform sends signed usage reports to the creator at the declared `reporting.frequency`:

```jsonc
{
  "format": "tool-revshare-report",
  "version": "0.1",
  "tool_id": "weather-lookup",
  "period": {
    "start": "2026-05-01T00:00:00Z",
    "end": "2026-05-31T23:59:59Z",
  },
  "metrics": {
    "invocations": 1234,
    "tokens": 567890,
    "active_users": 42,
  },
  "platform_revenue": 100.0,
  "signature": "base64-hmac-sha256",
}
```

**Conformance rules:**

- `format` MUST equal `"tool-revshare-report"`.
- `version` MUST equal `"0.1"`.
- `tool_id` MUST equal the corresponding manifest's `tool.id`.
- `platform_revenue` MUST be ≥ 0 (zero is valid — a reportable period with no revenue).
- `metrics.invocations` MUST be a non-negative integer.
- `metrics.tokens` and `metrics.active_users` are OPTIONAL.
- `signature` MUST be a non-empty base64 string.

## Part 3: Signature scheme

### Canonicalization

Both signer and verifier serialize the report to a canonical string before HMAC. The rules:

1. **Exclude** the `signature` field from the signed payload.
2. **Deep-sort** all object keys recursively (top-level AND every nested object).
3. **Preserve** array element order.
4. Use UTF-8 JSON output without extra whitespace.

Reference in [`src/signature.mjs`](./src/signature.mjs).

### Signing

```
payload = canonical_json(report_without_signature)
signature_base64 = base64(HMAC_SHA256(secret, payload))
```

### Verification

```
payload = canonical_json(report_without_signature)
expected_base64 = base64(HMAC_SHA256(secret, payload))
valid = constant_time_equal(report.signature, expected_base64)
```

Constant-time comparison MUST be used to prevent timing attacks. In Node, use `crypto.timingSafeEqual` on equal-length buffers.

## Part 4: Payout calculation

Once a report is verified:

```
gross_payout = round_2dp(manifest.revenue_share.rate × report.platform_revenue)
holdback = (gross_payout < manifest.revenue_share.minimum_payout) ? gross_payout : 0
net_payout = gross_payout - holdback
currency = manifest.revenue_share.currency
```

Output:

```json
{
  "gross_payout": 50.0,
  "holdback": 0.0,
  "net_payout": 50.0,
  "currency": "USD"
}
```

**Minimum-payout semantics:** all-or-nothing. If `gross_payout < minimum_payout`, the platform holds the entire gross amount. Once accrued gross ≥ minimum, the full amount is paid.

**Rounding:** naive 2-decimal-place rounding (`Math.round(x * 100) / 100`).

**`unit` field semantics:** the `revenue_share.unit` declares HOW the platform charged end users. It does NOT change the payout math — creator gets `rate × platform_revenue` regardless. The unit is descriptive metadata for reporting clarity.

## Contributing

Want to propose v0.2 (RSA signatures, streaming reports, multi-currency)? Open an issue.
