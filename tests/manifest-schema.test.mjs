import { describe, it, expect } from 'vitest';
import { ManifestSchema, validateManifest } from '../src/schema/manifest.mjs';

const validManifest = {
  format: 'tool-revshare',
  version: '0.1',
  tool: {
    id: 'weather-lookup',
    creator: { name: 'Aiden', payout_address: 'creator@example.com' },
  },
  revenue_share: {
    rate: 0.5,
    unit: 'per_invocation',
    currency: 'USD',
    minimum_payout: 1.0,
  },
  reporting: {
    frequency: 'monthly',
    signature_algo: 'hmac-sha256',
  },
};

describe('ManifestSchema', () => {
  it('accepts a valid manifest', () => {
    expect(() => ManifestSchema.parse(validManifest)).not.toThrow();
  });

  it('rejects wrong format literal', () => {
    expect(() => ManifestSchema.parse({ ...validManifest, format: 'wrong' })).toThrow();
  });

  it('rejects wrong version literal', () => {
    expect(() => ManifestSchema.parse({ ...validManifest, version: '0.2' })).toThrow();
  });

  it('rejects rate out of range (>1)', () => {
    const bad = { ...validManifest, revenue_share: { ...validManifest.revenue_share, rate: 1.5 } };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });

  it('rejects rate out of range (<0)', () => {
    const bad = { ...validManifest, revenue_share: { ...validManifest.revenue_share, rate: -0.1 } };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });

  it('accepts rate at boundary 0.0', () => {
    const m = { ...validManifest, revenue_share: { ...validManifest.revenue_share, rate: 0.0 } };
    expect(() => ManifestSchema.parse(m)).not.toThrow();
  });

  it('accepts rate at boundary 1.0', () => {
    const m = { ...validManifest, revenue_share: { ...validManifest.revenue_share, rate: 1.0 } };
    expect(() => ManifestSchema.parse(m)).not.toThrow();
  });

  it('rejects invalid unit', () => {
    const bad = {
      ...validManifest,
      revenue_share: { ...validManifest.revenue_share, unit: 'per_donut' },
    };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });

  it('rejects invalid frequency', () => {
    const bad = {
      ...validManifest,
      reporting: { ...validManifest.reporting, frequency: 'yearly' },
    };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });

  it('rejects invalid signature_algo', () => {
    const bad = {
      ...validManifest,
      reporting: { ...validManifest.reporting, signature_algo: 'md5' },
    };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });

  it('accepts opaque currency strings (e.g., "credits")', () => {
    const m = {
      ...validManifest,
      revenue_share: { ...validManifest.revenue_share, currency: 'credits' },
    };
    expect(() => ManifestSchema.parse(m)).not.toThrow();
  });

  it('rejects negative minimum_payout', () => {
    const bad = {
      ...validManifest,
      revenue_share: { ...validManifest.revenue_share, minimum_payout: -1 },
    };
    expect(() => ManifestSchema.parse(bad)).toThrow();
  });
});

describe('validateManifest', () => {
  it('returns ok=true for valid input', () => {
    const r = validateManifest(validManifest);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual([]);
  });

  it('returns ok=false with error list for invalid input', () => {
    const r = validateManifest({ format: 'wrong' });
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
    expect(typeof r.errors[0]).toBe('string');
  });
});
