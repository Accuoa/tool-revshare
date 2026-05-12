# tool-revshare

> **Revenue-share protocol for AI tool/skill creators.** Vendor-neutral spec for how marketplaces should pay creators. Manifest format, signed usage reports, verifiable payouts.

[![alpha demo](https://img.shields.io/badge/status-alpha%20demo-orange)](https://accuoa.github.io/tool-revshare/)

## Headline numbers

On a 30-sample benchmark (15 happy + 10 edge + 5 malformed):

- **100% verification + payout fidelity** (signed reports verify cleanly, payouts compute correctly; malformed inputs error cleanly)
- **0 external network calls** (verified by audit log)
- **Three byte-identical runs** (HMAC-SHA256 with deep-canonical JSON → deterministic)

Reproduce yourself: `npm install && npm run benchmark`. Methodology in [`calibration.md`](./calibration.md).

## What this is

- A **vendor-neutral spec** ([`SPEC.md`](./SPEC.md)) — manifest format, signed report format, HMAC signature scheme, payout calculation rules
- A **reference Node CLI** that validates manifests, verifies reports, computes payouts, and signs reports

## The problem

Every AI tool/skill marketplace handles creator revenue share differently — or doesn't. Anthropic Skills, GPT Store, Cursor MCP marketplaces — none have a clear, portable, verifiable model. Creators have no standard way to declare terms, no way to verify usage reports, no way to compute their own payouts.

## Quickstart

```bash
git clone https://github.com/Accuoa/tool-revshare.git
cd tool-revshare
npm install

# Validate a manifest
node src/cli.mjs validate-manifest --file examples/sample-manifest.json

# Verify a signed report (came from the platform)
node src/cli.mjs verify-report \
  --report examples/sample-report.json \
  --manifest examples/sample-manifest.json \
  --secret examples/sample-secret.txt

# Compute the payout
node src/cli.mjs compute-payout \
  --report examples/sample-report.json \
  --manifest examples/sample-manifest.json \
  --secret examples/sample-secret.txt
```

Platform-side: sign reports before sending them to creators:

```bash
node src/cli.mjs sign-report \
  --report unsigned-report.json \
  --secret shared-secret.txt \
  --out signed-report.json
```

## What's in the box

- **CLI** with `validate-manifest`, `verify-report`, `compute-payout`, `sign-report`
- **Spec** ([`SPEC.md`](./SPEC.md)) — manifest + report formats, HMAC-SHA256 signing rules, payout math
- **Zod schemas** for both manifest and report
- **30-sample benchmark** verifying signature + payout end-to-end

## Status

`alpha demo` — all four CLI subcommands work, signature math is correct, 30-sample benchmark passes Strong band. Multiple signature algorithms (RSA, Ed25519), streaming report formats, multi-currency conversion, and adoption-tracking are all ROADMAP items gated by signal.

## License

MIT — see [LICENSE](./LICENSE). The spec in [SPEC.md](./SPEC.md) is also MIT.
