import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Deep-canonicalize an object for deterministic JSON serialization.
 * Recursively sorts object keys. Preserves array element order.
 */
export function canonicalize(obj) {
  if (Array.isArray(obj)) {
    return JSON.stringify(obj.map((v) => JSON.parse(canonicalize(v))));
  }
  if (obj !== null && typeof obj === 'object') {
    const sorted = {};
    for (const key of Object.keys(obj).sort()) {
      sorted[key] = JSON.parse(canonicalize(obj[key]));
    }
    return JSON.stringify(sorted);
  }
  return JSON.stringify(obj);
}

/**
 * Sign a report. Excludes the `signature` field from the signed payload.
 */
export function signReport(report, secret) {
  const { signature: _, ...unsigned } = report;
  const payload = canonicalize(unsigned);
  return createHmac('sha256', secret).update(payload).digest('base64');
}

/**
 * Verify a report's signature. Constant-time comparison.
 * Returns false if signature is missing, wrong, or data was tampered.
 */
export function verifyReport(report, secret) {
  if (!report.signature) return false;
  const expected = signReport(report, secret);
  const a = Buffer.from(report.signature, 'base64');
  const b = Buffer.from(expected, 'base64');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
