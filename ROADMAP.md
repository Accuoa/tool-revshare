# Roadmap

## Done — v0.1 alpha

- Vendor-neutral revenue-share spec (manifest format + report format + signature scheme + payout math)
- CLI with `validate-manifest`, `sign-report`, `verify-report`, `compute-payout`
- Zod schemas for both manifest and report
- Deep-canonical JSON serialization for signing (sorted keys recursively)
- HMAC-SHA256 with constant-time verification
- 30-sample fidelity benchmark
- Audit-fetch wrapper for runtime privacy claims

## In flight

- Validation period: 30-day signal-collection window per the [portfolio strategy](https://github.com/Accuoa). v0.2 scope depends on what people do with the alpha.

## Planned (v0.2 candidates — pick from based on alpha signal)

- **More signature algorithms** — RSA, Ed25519. Public-key verification.
- **Streaming report format** — for marketplaces that prefer real-time over batch.
- **Multi-currency** — explicit support for ISO 4217 validation + conversion.
- **Adoption tracker** — registry of marketplaces that have implemented the spec.
- **Versioning rules** — apply the [format-survives-upgrades](https://github.com/Accuoa/format-survives-upgrades) rules to this format.
- **Reference implementations** in Python / Go / Rust — small ports.
- **Marketplace integration guides** — concrete docs for Anthropic Skills, GPT Store, Cursor MCP.

## Out of scope (probably never)

- Payment rails (Stripe, crypto, etc.) — marketplace concern.
- Cross-marketplace identity.
- Storing user data.
- Real-time fraud detection.
