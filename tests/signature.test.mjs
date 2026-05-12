import { describe, it, expect } from 'vitest';
import { signReport, verifyReport, canonicalize } from '../src/signature.mjs';

const baseReport = {
  format: 'tool-revshare-report',
  version: '0.1',
  tool_id: 't1',
  period: { start: '2026-05-01T00:00:00Z', end: '2026-05-31T23:59:59Z' },
  metrics: { invocations: 10 },
  platform_revenue: 50,
};

describe('canonicalize', () => {
  it('produces identical strings regardless of key order at top level', () => {
    const a = { format: 'x', version: '0.1', tool_id: 't' };
    const b = { tool_id: 't', version: '0.1', format: 'x' };
    expect(canonicalize(a)).toBe(canonicalize(b));
  });

  it('produces identical strings regardless of nested key order', () => {
    const a = { period: { start: 'a', end: 'b' } };
    const b = { period: { end: 'b', start: 'a' } };
    expect(canonicalize(a)).toBe(canonicalize(b));
  });

  it('preserves array element order', () => {
    const a = canonicalize({ list: [1, 2, 3] });
    const b = canonicalize({ list: [3, 2, 1] });
    expect(a).not.toBe(b);
  });

  it('produces valid JSON output', () => {
    const out = canonicalize({ a: 1, b: { c: [2, 3] } });
    expect(() => JSON.parse(out)).not.toThrow();
  });
});

describe('signReport', () => {
  it('returns base64 string', () => {
    const sig = signReport(baseReport, 'secret123');
    expect(typeof sig).toBe('string');
    expect(sig.length).toBeGreaterThan(0);
    expect(sig).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it('produces identical signature for identical input + secret', () => {
    const a = signReport(baseReport, 'secret123');
    const b = signReport(baseReport, 'secret123');
    expect(a).toBe(b);
  });

  it('produces identical signature regardless of input key order', () => {
    const reordered = {
      platform_revenue: 50,
      metrics: { invocations: 10 },
      period: { end: '2026-05-31T23:59:59Z', start: '2026-05-01T00:00:00Z' },
      tool_id: 't1',
      version: '0.1',
      format: 'tool-revshare-report',
    };
    const a = signReport(baseReport, 'secret123');
    const b = signReport(reordered, 'secret123');
    expect(a).toBe(b);
  });

  it('produces different signature for different secret', () => {
    const a = signReport(baseReport, 'secret123');
    const b = signReport(baseReport, 'differentSecret');
    expect(a).not.toBe(b);
  });

  it('excludes signature field if present in input', () => {
    const withSig = { ...baseReport, signature: 'oldsig' };
    const a = signReport(baseReport, 's');
    const b = signReport(withSig, 's');
    expect(a).toBe(b);
  });
});

describe('verifyReport', () => {
  it('returns true for correctly signed report', () => {
    const sig = signReport(baseReport, 'secret123');
    const signed = { ...baseReport, signature: sig };
    expect(verifyReport(signed, 'secret123')).toBe(true);
  });

  it('returns false when signature is tampered', () => {
    const sig = signReport(baseReport, 'secret123');
    const tampered = { ...baseReport, signature: sig.slice(0, -4) + 'AAAA' };
    expect(verifyReport(tampered, 'secret123')).toBe(false);
  });

  it('returns false when data is tampered after signing', () => {
    const sig = signReport(baseReport, 'secret123');
    const tampered = { ...baseReport, platform_revenue: 999, signature: sig };
    expect(verifyReport(tampered, 'secret123')).toBe(false);
  });

  it('returns false when secret is wrong', () => {
    const sig = signReport(baseReport, 'secret123');
    const signed = { ...baseReport, signature: sig };
    expect(verifyReport(signed, 'wrongSecret')).toBe(false);
  });

  it('returns false when signature is missing', () => {
    expect(verifyReport(baseReport, 'secret123')).toBe(false);
  });

  it('verifies independent of report key order', () => {
    const sig = signReport(baseReport, 'secret123');
    const reordered = {
      signature: sig,
      platform_revenue: 50,
      metrics: { invocations: 10 },
      period: { end: '2026-05-31T23:59:59Z', start: '2026-05-01T00:00:00Z' },
      tool_id: 't1',
      version: '0.1',
      format: 'tool-revshare-report',
    };
    expect(verifyReport(reordered, 'secret123')).toBe(true);
  });
});
