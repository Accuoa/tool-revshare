import { describe, it, expect } from 'vitest';
import { computePayout } from '../src/payout.mjs';

const manifest = {
  format: 'tool-revshare',
  version: '0.1',
  tool: { id: 't1', creator: { name: 'A', payout_address: 'a@b' } },
  revenue_share: { rate: 0.5, unit: 'per_invocation', currency: 'USD', minimum_payout: 1.0 },
  reporting: { frequency: 'monthly', signature_algo: 'hmac-sha256' },
};

const report = {
  format: 'tool-revshare-report',
  version: '0.1',
  tool_id: 't1',
  period: { start: '2026-05-01T00:00:00Z', end: '2026-05-31T23:59:59Z' },
  metrics: { invocations: 100 },
  platform_revenue: 100,
  signature: 'unused-in-this-test',
};

describe('computePayout', () => {
  it('computes gross_payout = rate × platform_revenue', () => {
    const r = computePayout(manifest, report);
    expect(r.gross_payout).toBe(50.0);
  });

  it('uses manifest currency in output', () => {
    const r = computePayout(manifest, report);
    expect(r.currency).toBe('USD');
  });

  it('holds back full amount when gross < minimum_payout', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, minimum_payout: 100 } };
    const r = computePayout(m, report);
    expect(r.gross_payout).toBe(50.0);
    expect(r.holdback).toBe(50.0);
    expect(r.net_payout).toBe(0);
  });

  it('pays full amount when gross >= minimum_payout', () => {
    const r = computePayout(manifest, report);
    expect(r.gross_payout).toBe(50.0);
    expect(r.holdback).toBe(0);
    expect(r.net_payout).toBe(50.0);
  });

  it('pays full amount when gross exactly equals minimum_payout', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, minimum_payout: 50.0 } };
    const r = computePayout(m, report);
    expect(r.net_payout).toBe(50.0);
    expect(r.holdback).toBe(0);
  });

  it('returns 0 payout when rate is 0', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, rate: 0 } };
    const r = computePayout(m, report);
    expect(r.gross_payout).toBe(0);
    expect(r.net_payout).toBe(0);
  });

  it('returns full revenue when rate is 1', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, rate: 1 } };
    const r = computePayout(m, report);
    expect(r.gross_payout).toBe(100);
    expect(r.net_payout).toBe(100);
  });

  it('returns 0 payout when platform_revenue is 0', () => {
    const rpt = { ...report, platform_revenue: 0 };
    const r = computePayout(manifest, rpt);
    expect(r.gross_payout).toBe(0);
    expect(r.net_payout).toBe(0);
  });

  it('rounds to 2 decimal places', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, rate: 0.333333 } };
    const rpt = { ...report, platform_revenue: 100 };
    const r = computePayout(m, rpt);
    expect(r.gross_payout).toBe(33.33);
  });

  it('handles large numbers without overflow', () => {
    const rpt = { ...report, platform_revenue: 1000000 };
    const r = computePayout(manifest, rpt);
    expect(r.gross_payout).toBe(500000);
  });

  it('passes opaque currency strings through', () => {
    const m = { ...manifest, revenue_share: { ...manifest.revenue_share, currency: 'credits' } };
    const r = computePayout(m, report);
    expect(r.currency).toBe('credits');
  });
});
