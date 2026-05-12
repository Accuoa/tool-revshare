import { describe, it, expect } from 'vitest';
import { ReportSchema, validateReport } from '../src/schema/report.mjs';

const validReport = {
  format: 'tool-revshare-report',
  version: '0.1',
  tool_id: 'weather-lookup',
  period: {
    start: '2026-05-01T00:00:00Z',
    end: '2026-05-31T23:59:59Z',
  },
  metrics: {
    invocations: 1234,
    tokens: 567890,
    active_users: 42,
  },
  platform_revenue: 100.0,
  signature: 'aGVsbG8td29ybGQtZXhhbXBsZQ==',
};

describe('ReportSchema', () => {
  it('accepts a valid report', () => {
    expect(() => ReportSchema.parse(validReport)).not.toThrow();
  });

  it('rejects wrong format literal', () => {
    expect(() => ReportSchema.parse({ ...validReport, format: 'wrong' })).toThrow();
  });

  it('rejects wrong version literal', () => {
    expect(() => ReportSchema.parse({ ...validReport, version: '0.2' })).toThrow();
  });

  it('rejects negative platform_revenue', () => {
    expect(() => ReportSchema.parse({ ...validReport, platform_revenue: -1 })).toThrow();
  });

  it('accepts zero platform_revenue', () => {
    expect(() => ReportSchema.parse({ ...validReport, platform_revenue: 0 })).not.toThrow();
  });

  it('accepts metrics with all three fields', () => {
    expect(() => ReportSchema.parse(validReport)).not.toThrow();
  });

  it('accepts metrics with only invocations (other fields optional)', () => {
    const r = { ...validReport, metrics: { invocations: 100 } };
    expect(() => ReportSchema.parse(r)).not.toThrow();
  });

  it('rejects missing signature', () => {
    const { signature, ...rest } = validReport;
    expect(() => ReportSchema.parse(rest)).toThrow();
  });

  it('rejects empty signature', () => {
    expect(() => ReportSchema.parse({ ...validReport, signature: '' })).toThrow();
  });

  it('rejects missing tool_id', () => {
    const { tool_id, ...rest } = validReport;
    expect(() => ReportSchema.parse(rest)).toThrow();
  });
});

describe('validateReport', () => {
  it('returns ok=true for valid input', () => {
    const r = validateReport(validReport);
    expect(r.ok).toBe(true);
  });

  it('returns ok=false with errors for invalid input', () => {
    const r = validateReport({ format: 'wrong' });
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });
});
