# Usage

## Install

```bash
git clone https://github.com/Accuoa/tool-revshare.git
cd tool-revshare
npm install
```

## CLI

### `validate-manifest`

Validate a `tool-revshare.json` manifest against the v0.1 schema.

```bash
node src/cli.mjs validate-manifest --file <manifest.json>
```

Exits 0 if valid, 1 with error list if not.

### `sign-report`

Platform-side: sign an unsigned report with a shared secret.

```bash
node src/cli.mjs sign-report --report <unsigned.json> --secret <secret> --out <signed.json>
```

| Flag             | Required | Meaning                                         |
| ---------------- | -------- | ----------------------------------------------- |
| `--report`, `-r` | yes      | path to unsigned report JSON                    |
| `--secret`, `-s` | yes      | secret string OR path to file containing secret |
| `--out`, `-o`    | yes      | path to write signed report                     |

The `--secret` argument auto-detects: if it resolves to a readable file, the file's contents are used; otherwise the argument itself is treated as the secret.

### `verify-report`

Creator-side: verify a signed report against a manifest and the shared secret.

```bash
node src/cli.mjs verify-report --report <signed.json> --manifest <manifest.json> --secret <secret>
```

Checks (in order): manifest schema valid, report schema valid, `report.tool_id` matches `manifest.tool.id`, HMAC-SHA256 signature verifies with the shared secret. Exits 0 on all pass, 1 on any failure.

### `compute-payout`

Verify a report (runs `verify-report` first), then compute the creator's payout.

```bash
node src/cli.mjs compute-payout --report <signed.json> --manifest <manifest.json> --secret <secret>
```

Prints JSON with `{gross_payout, holdback, net_payout, currency}`. Exits 0 on success, 1 if verification fails.

### `--version` / `--help`

Self-explanatory.

## Programmatic use

```js
import { validateManifest } from 'tool-revshare/src/schema/manifest.mjs';
import { validateReport } from 'tool-revshare/src/schema/report.mjs';
import { verifyReport, signReport } from 'tool-revshare/src/signature.mjs';
import { computePayout } from 'tool-revshare/src/payout.mjs';

const manifest = JSON.parse(readFileSync('manifest.json', 'utf-8'));
const report = JSON.parse(readFileSync('signed-report.json', 'utf-8'));
const secret = 'shared-secret';

if (!validateManifest(manifest).ok) throw new Error('bad manifest');
if (!validateReport(report).ok) throw new Error('bad report');
if (!verifyReport(report, secret)) throw new Error('signature invalid');

const payout = computePayout(manifest, report);
// { gross_payout: 50.0, holdback: 0, net_payout: 50.0, currency: 'USD' }
```

## Full demo

```bash
./examples/full-cycle.sh
```

Runs the complete sign → verify → compute cycle using the bundled sample manifest, secret, and a generated report.

## Reproducing the headline numbers

```bash
npm run benchmark
```

Uses 30 committed samples (`benchmark/data/`). Output is deterministic — three runs produce byte-identical results.

## Limitations (alpha)

- HMAC-SHA256 is the only supported signature algorithm. RSA / Ed25519 are v0.2 candidates.
- Batch reports only. Streaming / real-time reports are v0.2 candidates.
- Multi-currency conversion is out of scope. Reports MUST be in the manifest's declared currency.
- No payment rails — this is a protocol, not a payment processor.
