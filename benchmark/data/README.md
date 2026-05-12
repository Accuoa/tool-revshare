# Benchmark dataset

30 hand-built bundles testing manifest validation + report signature verification + payout calculation.

## Files

- `samples.jsonl` — one bundle per line. Each bundle is `{manifest, report, secret}`. Malformed samples use the wrapper format `{"__raw_manifest__": "...", "__raw_report__": "...", "__secret__": "...", "__malformed__": true}`.
- `expected.jsonl` — paired expected outcomes per line. Either `{verified: true, expected_payout: {gross_payout, holdback, net_payout, currency}}` or `{expected_error: "<regex>"}`.

## Composition

- **15 happy-path** (lines 1–15): valid manifests + correctly signed reports. Vary rate (0.1, 0.3, 0.5, 0.7, 0.9), unit (per_invocation, per_token, per_active_user), platform_revenue ($10, $100, $1000), and minimum_payout boundary cases.
- **10 edge-case** (lines 16–25): zero platform_revenue, revenue exactly at minimum boundary, very large numbers, rate 0.0, rate 1.0, manifest with catchall extras, report with extra metrics keys, empty creator name, opaque "credits" currency, high-precision rate (0.123456789).
- **5 malformed** (lines 26–30): invalid manifest format literal, rate out of range, report signature tampered, report tool_id mismatches manifest, completely invalid JSON.

## License

MIT.
