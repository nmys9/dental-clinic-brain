import { z } from 'zod';

/** Trims leading/trailing whitespace and collapses consecutive spaces, preserving casing. */
export function normalizeTreatmentName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** Lowercase comparison key for clinic-scoped uniqueness (Spec 005 R61). */
export function normalizeTreatmentNameKey(value: string): string {
  return normalizeTreatmentName(value).toLowerCase();
}

type PriceParseResult =
  | { ok: true; value: string }
  | { ok: false; code: 'M63' | 'M64' | 'M69' };

/**
 * Validates and normalizes a USD price to an exact 2-decimal string without
 * floating-point rounding or an arbitrary upper limit (Spec 005 R20, R63).
 */
export function parseTreatmentPrice(raw: unknown): PriceParseResult {
  if (raw === undefined || raw === null) return { ok: false, code: 'M63' };

  let text: string;
  if (typeof raw === 'string') {
    text = raw.trim();
    if (text === '') return { ok: false, code: 'M63' };
  } else if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return { ok: false, code: 'M69' };
    text = String(raw);
  } else {
    return { ok: false, code: 'M69' };
  }

  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) {
    return { ok: false, code: 'M69' };
  }

  if (!/^[+-]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(text)) {
    return { ok: false, code: 'M69' };
  }

  const negative = text.startsWith('-');
  const unsigned = text.replace(/^[+-]/, '');
  const [rawInt = '', rawFrac = ''] = unsigned.split('.');
  const intPart = rawInt.replace(/^0+(?=\d)/, '') || '0';
  const fracPart = rawFrac.padEnd(2, '0');

  if (negative || (intPart === '0' && fracPart === '00')) {
    return { ok: false, code: 'M64' };
  }

  return { ok: true, value: `${intPart}.${fracPart}` };
}

/** Missing, null and blank text all count as empty. */
const text = z.preprocess((v) => (v == null ? '' : v), z.string());

const priceSchema = z.any().transform((raw, ctx): string => {
  const parsed = parseTreatmentPrice(raw);
  if (!parsed.ok) {
    ctx.addIssue({ code: 'custom', message: parsed.code });
    return z.NEVER;
  }
  return parsed.value;
});

export const treatmentInputSchema = z.object({
  name: text.transform(normalizeTreatmentName).pipe(z.string().min(1, 'M59')),
  description: text
    .transform((v) => v.trim())
    .pipe(z.string().min(1, 'M61').max(1000, 'M62')),
  price: priceSchema,
});

export type TreatmentInput = z.infer<typeof treatmentInputSchema>;

export const treatmentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
});

export type TreatmentListQuery = z.infer<typeof treatmentListQuerySchema>;
