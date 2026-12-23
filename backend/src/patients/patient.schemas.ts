import { z } from 'zod';
import { toE164 } from '../common/phone.js';

const ENGLISH = 'A-Za-z';
// Arabic letters and vowel marks, without Arabic digits or punctuation.
const ARABIC = '\\u0621-\\u063A\\u0641-\\u0652\\u0670-\\u06D3';
const WORD = `[${ENGLISH}${ARABIC}]+`;
const FULL_NAME = new RegExp(`^${WORD}(?: ${WORD})+$`);

/** Spec 001 R2. */
export function normalizeSpaces(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

/** Today's date (YYYY-MM-DD) in the server's time zone; set TZ to change it. */
function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Missing, null and blank text all count as empty. */
const text = z.preprocess((v) => (v == null ? '' : v), z.string());

const optionalText = text.transform((v) => v.trim() || null);

export const patientInputSchema = z
  .object({
    fullName: text.transform(normalizeSpaces).pipe(
      z.string().min(1, 'M3').regex(FULL_NAME, 'M4'),
    ),
    phoneCountry: text.transform((v) => v.trim().toUpperCase()),
    phoneNumber: text
      .transform((v) => (v.trim() ? v : ''))
      .pipe(z.string().min(1, 'M5')),
    dateOfBirth: text.pipe(
      z.iso.date('M7').refine((v) => v <= today(), 'M8'),
    ),
    gender: z.enum(['Male', 'Female'], 'M9'),
    address: optionalText,
    medicalNotes: optionalText,
  })
  .refine((input) => !input.phoneNumber || toE164(input.phoneNumber, input.phoneCountry) !== null, {
    path: ['phoneNumber'],
    error: 'M6',
    // Also check the phone when other fields are invalid, so the form shows every error at once.
    when: ({ value }) => typeof (value as { phoneNumber?: unknown })?.phoneNumber === 'string',
  })
  .transform((input) => ({
    ...input,
    phoneNumber: toE164(input.phoneNumber, input.phoneCountry)!,
  }));

export type PatientInput = z.infer<typeof patientInputSchema>;

export const patientListQuerySchema = z.object({
  search: z.string().optional().default('').transform(normalizeSpaces),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
});

export type PatientListQuery = z.infer<typeof patientListQuerySchema>;

export const deletePatientQuerySchema = z.object({
  createdByMistake: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

export type DeletePatientQuery = z.infer<typeof deletePatientQuerySchema>;
