import { z } from 'zod';

export const ReportSchema = z.object({
  format: z.literal('tool-revshare-report'),
  version: z.literal('0.1'),
  tool_id: z.string().min(1),
  period: z.object({
    start: z.string().min(1),
    end: z.string().min(1),
  }),
  metrics: z
    .object({
      invocations: z.number().int().nonnegative(),
      tokens: z.number().int().nonnegative().optional(),
      active_users: z.number().int().nonnegative().optional(),
    })
    .catchall(z.unknown()),
  platform_revenue: z.number().nonnegative(),
  signature: z.string().min(1),
});

export function validateReport(input) {
  const result = ReportSchema.safeParse(input);
  if (result.success) return { ok: true, errors: [] };
  return {
    ok: false,
    errors: result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
  };
}
