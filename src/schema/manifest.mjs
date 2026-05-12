import { z } from 'zod';

export const ManifestSchema = z.object({
  format: z.literal('tool-revshare'),
  version: z.literal('0.1'),
  tool: z
    .object({
      id: z.string().min(1),
      creator: z
        .object({
          name: z.string(),
          payout_address: z.string(),
        })
        .catchall(z.unknown()),
    })
    .catchall(z.unknown()),
  revenue_share: z
    .object({
      rate: z.number().min(0).max(1),
      unit: z.enum(['per_invocation', 'per_token', 'per_active_user']),
      currency: z.string().min(1),
      minimum_payout: z.number().min(0),
    })
    .catchall(z.unknown()),
  reporting: z
    .object({
      frequency: z.enum(['daily', 'weekly', 'monthly']),
      signature_algo: z.enum(['hmac-sha256']),
    })
    .catchall(z.unknown()),
});

export function validateManifest(input) {
  const result = ManifestSchema.safeParse(input);
  if (result.success) return { ok: true, errors: [] };
  return {
    ok: false,
    errors: result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
  };
}
