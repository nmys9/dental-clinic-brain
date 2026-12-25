import { z } from 'zod';

/**
 * Calculates Final Cost = Full Cost - (Full Cost * Discount / 100) using exact
 * integer arithmetic before rounding Half Up to 2 decimal places (Spec 002 R20, R23).
 */
export function calculateFinalCost(fullCost: string, discountPercent: number): string {
  const [rawInt = '0', rawFrac = ''] = fullCost.split('.');
  const cents = BigInt(rawInt) * 100n + BigInt(rawFrac.padEnd(2, '0').slice(0, 2));
  const numerator = cents * BigInt(100 - discountPercent);
  const finalCents = (numerator + 50n) / 100n;
  const dollars = finalCents / 100n;
  const remainder = finalCents % 100n;
  return `${dollars}.${remainder.toString().padStart(2, '0')}`;
}

type DiscountParseResult =
  | { ok: true; value: number }
  | { ok: false; code: 'M25' | 'M26' | 'M27' };

export function parseDiscount(raw: unknown): DiscountParseResult {
  if (raw === undefined || raw === null) return { ok: true, value: 0 };

  let num: number;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return { ok: true, value: 0 };
    if (!/^[+-]?\d+$/.test(trimmed)) return { ok: false, code: 'M27' };
    num = Number(trimmed);
  } else if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || !Number.isInteger(raw)) return { ok: false, code: 'M27' };
    num = raw;
  } else {
    return { ok: false, code: 'M27' };
  }

  if (num < 0) return { ok: false, code: 'M25' };
  if (num > 50) return { ok: false, code: 'M26' };
  return { ok: true, value: num };
}

export type ParsedId = number | null | 'INVALID';

function parseOptionalId(raw: unknown): ParsedId {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') return null;
    if (!/^\d+$/.test(trimmed)) return 'INVALID';
    const n = Number(trimmed);
    return n >= 1 && n <= 2_147_483_647 ? n : 'INVALID';
  }
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 1 && raw <= 2_147_483_647 ? raw : 'INVALID';
  }
  return 'INVALID';
}

const optionalIdSchema = z.any().optional().transform(parseOptionalId);

const descriptionSchema = z
  .any()
  .optional()
  .transform((v) => (v == null ? '' : String(v)).trim())
  .pipe(z.string().max(1000, 'M24'))
  .transform((v) => (v === '' ? null : v));

const discountSchema = z
  .any()
  .optional()
  .transform((raw, ctx): number => {
    const parsed = parseDiscount(raw);
    if (!parsed.ok) {
      ctx.addIssue({ code: 'custom', message: parsed.code });
      return z.NEVER;
    }
    return parsed.value;
  });

const fullCostOverrideSchema = z
  .any()
  .optional()
  .superRefine((val, ctx) => {
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      ctx.addIssue({ code: 'custom', message: 'M28' });
    }
  });

const statusOverrideSchema = z
  .any()
  .optional()
  .superRefine((val, ctx) => {
    if (val === 'Completed') {
      ctx.addIssue({ code: 'custom', message: 'M29' });
    }
  });

export const createTreatmentPlanSchema = z.object({
  patientId: optionalIdSchema,
  doctorId: optionalIdSchema,
  treatmentId: optionalIdSchema,
  description: descriptionSchema,
  discountPercent: discountSchema,
  fullCost: fullCostOverrideSchema,
  status: statusOverrideSchema,
});

export type CreateTreatmentPlanInput = z.infer<typeof createTreatmentPlanSchema>;

export const updateTreatmentPlanSchema = z.object({
  patientId: optionalIdSchema.optional(),
  doctorId: optionalIdSchema.optional(),
  createdAt: z.any().optional(),
  treatmentId: optionalIdSchema,
  description: descriptionSchema,
  discountPercent: discountSchema,
  fullCost: fullCostOverrideSchema,
  status: z.any().optional(),
});

export type UpdateTreatmentPlanInput = z.infer<typeof updateTreatmentPlanSchema>;

export const treatmentPlanListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
});

export type TreatmentPlanListQuery = z.infer<typeof treatmentPlanListQuerySchema>;
