/**
 * Compute payout given a verified manifest + report.
 * Both inputs are assumed validated (this module does NOT re-validate).
 *
 * Returns: { gross_payout, holdback, net_payout, currency }
 * All monetary values rounded to 2 decimal places.
 *
 * Semantics:
 * - gross_payout = round2(rate × platform_revenue)
 * - holdback = (gross_payout < minimum_payout) ? gross_payout : 0
 * - net_payout = gross_payout - holdback
 */
export function computePayout(manifest, report) {
  const rate = manifest.revenue_share.rate;
  const minimum = manifest.revenue_share.minimum_payout;
  const revenue = report.platform_revenue;
  const currency = manifest.revenue_share.currency;

  const grossRaw = rate * revenue;
  const gross_payout = Math.round(grossRaw * 100) / 100;

  const holdback = gross_payout < minimum ? gross_payout : 0;
  const net_payout = Math.round((gross_payout - holdback) * 100) / 100;

  return { gross_payout, holdback, net_payout, currency };
}
