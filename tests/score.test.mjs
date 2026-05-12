import { describe, it, expect } from 'vitest';
import { scoreSample } from '../benchmark/score.mjs';

describe('scoreSample', () => {
  it('passes for happy path with matching verified flag and payout', () => {
    const actual = {
      ok: true,
      verified: true,
      payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    expect(scoreSample(actual, expected).passed).toBe(true);
  });

  it('fails when verified mismatches', () => {
    const actual = { ok: true, verified: false, payout: null };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/verified/i);
  });

  it('fails when gross_payout mismatches', () => {
    const actual = {
      ok: true,
      verified: true,
      payout: { gross_payout: 99, holdback: 0, net_payout: 99, currency: 'USD' },
    };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/gross_payout/i);
  });

  it('fails when net_payout mismatches', () => {
    const actual = {
      ok: true,
      verified: true,
      payout: { gross_payout: 50, holdback: 0, net_payout: 99, currency: 'USD' },
    };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/net_payout/i);
  });

  it('fails when holdback mismatches', () => {
    const actual = {
      ok: true,
      verified: true,
      payout: { gross_payout: 50, holdback: 50, net_payout: 0, currency: 'USD' },
    };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/holdback/i);
  });

  it('fails when currency mismatches', () => {
    const actual = {
      ok: true,
      verified: true,
      payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'EUR' },
    };
    const expected = {
      verified: true,
      expected_payout: { gross_payout: 50, holdback: 0, net_payout: 50, currency: 'USD' },
    };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/currency/i);
  });

  it('passes for malformed sample when error matches regex', () => {
    const actual = { ok: false, error: 'manifest format wrong' };
    const expected = { expected_error: 'format' };
    expect(scoreSample(actual, expected).passed).toBe(true);
  });

  it('fails for malformed sample when actual succeeds', () => {
    const actual = { ok: true, verified: true, payout: {} };
    const expected = { expected_error: 'format' };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/expected error/i);
  });

  it('fails for malformed sample when error regex does not match', () => {
    const actual = { ok: false, error: 'something else broke' };
    const expected = { expected_error: 'format' };
    const r = scoreSample(actual, expected);
    expect(r.passed).toBe(false);
    expect(r.reason).toMatch(/did not match/i);
  });
});
