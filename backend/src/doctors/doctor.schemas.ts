import { z } from 'zod';
import { toE164 } from '../common/phone.js';

/** Trims leading/trailing whitespace and collapses consecutive spaces, preserving casing. */
export function normalizeDoctorName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** Lowercase comparison key for clinic-scoped uniqueness (Spec 004 R53). */
export function normalizeDoctorNameKey(value: string): string {
  return normalizeDoctorName(value).toLowerCase();
}

/** Missing, null and blank text all count as empty. */
const text = z.preprocess((v) => (v == null ? '' : v), z.string());

export const doctorInputSchema = z
  .object({
    name: text.transform(normalizeDoctorName).pipe(z.string().min(1, 'M49')),
    phoneCountry: text.transform((v) => v.trim().toUpperCase()),
    phoneNumber: text
      .transform((v) => (v.trim() ? v : ''))
      .pipe(z.string().min(1, 'M50')),
    specialty: text.transform((v) => v.trim()).pipe(z.string().min(1, 'M51')),
    createdAt: z.any().optional().refine((v) => v === undefined, 'M57'),
  })
  .refine((input) => !input.phoneNumber || toE164(input.phoneNumber, input.phoneCountry) !== null, {
    path: ['phoneNumber'],
    error: 'M6',
    when: ({ value }) => typeof (value as { phoneNumber?: unknown })?.phoneNumber === 'string',
  })
  .transform(({ createdAt: _createdAt, ...input }) => ({
    ...input,
    phoneNumber: toE164(input.phoneNumber, input.phoneCountry)!,
  }));

export type DoctorInput = z.infer<typeof doctorInputSchema>;
