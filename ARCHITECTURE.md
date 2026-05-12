# Architecture

## Big picture

```
                  ┌─────────────────────────────────┐
                  │ user runs:                      │
                  │ tool-revshare compute-payout    │
                  │   --report signed.json          │
                  │   --manifest manifest.json      │
                  │   --secret secret.txt           │
                  └────────────┬────────────────────┘
                               │
                               ▼
              ┌──────────────────────────────────────┐
              │   CLI (src/cli.mjs)                  │
              │                                      │
              │   ┌──────────────────────────────┐   │
              │   │  validateManifest()          │   │
              │   │  src/schema/manifest.mjs     │   │
              │   └──────────────┬───────────────┘   │
              │                  │                   │
              │   ┌──────────────▼───────────────┐   │
              │   │  validateReport()            │   │
              │   │  src/schema/report.mjs       │   │
              │   └──────────────┬───────────────┘   │
              │                  │                   │
              │   ┌──────────────▼───────────────┐   │
              │   │  tool_id match check         │   │
              │   └──────────────┬───────────────┘   │
              │                  │                   │
              │   ┌──────────────▼───────────────┐   │
              │   │  verifyReport()              │   │
              │   │  src/signature.mjs           │   │
              │   │  (deep-canonical JSON +      │   │
              │   │   HMAC-SHA256 + timingSafe)  │   │
              │   └──────────────┬───────────────┘   │
              │                  │                   │
              │   ┌──────────────▼───────────────┐   │
              │   │  computePayout()             │   │
              │   │  src/payout.mjs              │   │
              │   └──────────────┬───────────────┘   │
              └──────────────────┼───────────────────┘
                                 │
                                 ▼
                  {gross_payout, holdback, net_payout, currency}
```

## Module map

| File                      | Responsibility                                                                                                    |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/cli.mjs`             | argv parsing, subcommand dispatch, I/O                                                                            |
| `src/schema/manifest.mjs` | Zod schema for tool-revshare manifest                                                                             |
| `src/schema/report.mjs`   | Zod schema for tool-revshare-report                                                                               |
| `src/signature.mjs`       | `canonicalize()`, `signReport()`, `verifyReport()` — deep-canonical JSON + HMAC-SHA256 with constant-time compare |
| `src/payout.mjs`          | `computePayout(manifest, report)` — rate × revenue arithmetic with minimum holdback                               |
| `src/audit.mjs`           | Outbound-fetch audit wrapper (verbatim from sibling projects)                                                     |
| `benchmark/run.mjs`       | 30-sample fidelity harness                                                                                        |
| `benchmark/score.mjs`     | Per-sample scorer                                                                                                 |

## Determinism

Pure structural — same input + same secret → byte-identical output. Three back-to-back calibration runs produce identical results (verified via `diff`).

The critical bit is JSON canonicalization in `src/signature.mjs`. Both signer and verifier must produce the same canonical string. The implementation:

- Sorts ALL object keys recursively (top-level AND every nested object)
- Preserves array element order
- Excludes the `signature` field from the signed payload
- Uses `JSON.stringify` without extra whitespace

Conformance tests in the benchmark cover deliberately-shuffled key orders.

## Privacy at runtime

The pipeline makes zero outbound HTTP calls. An audit-fetch wrapper (`src/audit.mjs`, copied verbatim from sibling projects) is in place so that any future feature that adds network I/O inherits the audit infrastructure. The benchmark runner truncates the audit log at start and asserts no `internal: false` entries at end.

## Why HMAC instead of JWT?

JWT bundles the signature with the payload in compact base64. tool-revshare uses a JSON object with an explicit `signature` field instead. Three reasons:

1. **Auditability.** A creator should be able to look at a report and read every field, including the signature, in plain JSON.
2. **No algorithm-confusion attacks.** JWT's `alg` field famously enables substitution attacks (e.g., signed with `none`). tool-revshare's `signature_algo` is in the _manifest_, not the report.
3. **Tooling.** Every language has `JSON.parse` and a crypto library. JWT requires a JWT library.

## Why no LLM in this pipeline?

1. **Determinism.** The whole protocol is verifiable bit-by-bit. An LLM would introduce non-determinism, breaking signatures.
2. **Privacy.** "Zero external calls" is a verifiable property.
3. **Reviewability.** Anyone can review the payout math line-by-line.

## Threat model (alpha)

- **In scope:** preventing tampering of usage reports after platform sends them. HMAC signature + constant-time verification cover this.
- **Out of scope:** preventing the _platform itself_ from lying. If the platform reports `platform_revenue: 0` when actually it was $1000, the signature is valid and the creator's payout is zero. The spec doesn't fix this — but it does make the platform's report a signed, archived claim the creator can hold them to.
- **Out of scope:** secret distribution. Must be established out-of-band.
- **Out of scope:** key rotation, replay attacks (v0.2 candidates).
