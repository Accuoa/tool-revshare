export function scoreSample(actual, expected) {
  if ('expected_error' in expected) {
    if (actual.ok) {
      return {
        passed: false,
        reason: `expected error matching ${expected.expected_error} but got success`,
      };
    }
    const re = new RegExp(expected.expected_error, 'i');
    if (!re.test(actual.error)) {
      return {
        passed: false,
        reason: `error "${actual.error}" did not match pattern ${expected.expected_error}`,
      };
    }
    return { passed: true };
  }

  if (!actual.ok) {
    return { passed: false, reason: `unexpected error: ${actual.error}` };
  }

  if (actual.verified !== expected.verified) {
    return {
      passed: false,
      reason: `verified mismatch: got ${actual.verified}, expected ${expected.verified}`,
    };
  }

  const expectedPayout = expected.expected_payout;
  const actualPayout = actual.payout;

  for (const field of ['gross_payout', 'holdback', 'net_payout']) {
    if (actualPayout[field] !== expectedPayout[field]) {
      return {
        passed: false,
        reason: `${field} mismatch: got ${actualPayout[field]}, expected ${expectedPayout[field]}`,
      };
    }
  }
  if (actualPayout.currency !== expectedPayout.currency) {
    return {
      passed: false,
      reason: `currency mismatch: got "${actualPayout.currency}", expected "${expectedPayout.currency}"`,
    };
  }

  return { passed: true };
}
