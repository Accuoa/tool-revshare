#!/usr/bin/env bash
# Full revenue-share cycle: sign report → verify → compute payout.
#
# Usage: ./examples/full-cycle.sh
# (No arguments — uses the bundled sample manifest/secret and a generated report.)

set -euo pipefail

CLI="$(dirname "$0")/../src/cli.mjs"
EXAMPLES="$(dirname "$0")"
TMP="$(mktemp -d)"

echo "→ Step 1: validate manifest"
node "$CLI" validate-manifest --file "$EXAMPLES/sample-manifest.json"

echo ""
echo "→ Step 2: build an unsigned report"
cat > "$TMP/unsigned.json" <<'EOF'
{
  "format": "tool-revshare-report",
  "version": "0.1",
  "tool_id": "weather-lookup",
  "period": { "start": "2026-06-01T00:00:00Z", "end": "2026-06-30T23:59:59Z" },
  "metrics": { "invocations": 500 },
  "platform_revenue": 200
}
EOF
cat "$TMP/unsigned.json"

echo ""
echo "→ Step 3: platform signs the report"
node "$CLI" sign-report --report "$TMP/unsigned.json" --secret "$EXAMPLES/sample-secret.txt" --out "$TMP/signed.json"

echo ""
echo "→ Step 4: creator verifies the signature"
node "$CLI" verify-report --report "$TMP/signed.json" --manifest "$EXAMPLES/sample-manifest.json" --secret "$EXAMPLES/sample-secret.txt"

echo ""
echo "→ Step 5: creator computes their payout"
node "$CLI" compute-payout --report "$TMP/signed.json" --manifest "$EXAMPLES/sample-manifest.json" --secret "$EXAMPLES/sample-secret.txt"

echo ""
echo "→ Cleanup"
rm -rf "$TMP"
