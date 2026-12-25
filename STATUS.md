# Project Status

**Last Updated Date:** 2026-12-25

## Done

- Completed product discovery documentation.
- Documented ADR-001 (Clinic Account Model) and ADR-002 (Treatment Plan Structure).
- Created five feature specifications (001–005) and the pending Spec 006 file.
- Prepared test documentation for the five feature specifications (001-005).
- Created and agreed on the technical architecture (ARCHITECTURE.md).
- Updated the feature implementation skill with explicit approval and verification rules.
- Updated the project README.
- Implemented Spec 001 (Patient Management), except closing patient files: `backend/` and `frontend/`.
  - Backend: 47 Vitest tests passed on PostgreSQL, covering AC1–AC15, AC19, and AC20 (T01–T15, T19, T20).
  - Frontend: 6 Vitest tests passed.
- Reviewed and approved the Spec 001 implementation.
- Implemented Spec 004 (Doctor Management): `backend/` and `frontend/`, plus Prisma schema and migration (`20261225000000_add_doctors`).
  - Backend: 20 Vitest tests passed on PostgreSQL (`backend/test/doctors.spec.ts`).
  - Frontend: 16 Vitest tests passed (`frontend/src/app/features/doctors/doctors.spec.ts`).
  - Test matrix (`tests/tests-004.md`): 17 Pass, 0 Partial, 0 Fail, 0 Not Run (T1–T17).
- Implemented Spec 005 (Predefined Treatment Management): `backend/` and `frontend/`, plus Prisma schema and migration (`20261225131842_add_predefined_treatments`).
  - Backend: typecheck passed; 10 Vitest tests passed on PostgreSQL (`backend/test/treatments.spec.ts`).
  - Frontend: 7 Vitest tests passed (`frontend/src/app/features/treatments/treatments.spec.ts`); `ng build` succeeded.
  - Test matrix (`tests/tests-005.md`): 21 Pass, 0 Partial, 0 Fail, 0 Not Run (T20/AC71 unblocked and verified with Spec 002).
- Implemented Spec 002 (Treatment Plan Management): `backend/` and `frontend/`, plus Prisma schema and migration (`20261225193435_add_treatment_plans`).
  - Backend: typecheck passed; 19 Vitest tests passed on PostgreSQL (`backend/test/treatment-plans.spec.ts`); 96 total backend tests passed across 4 suites.
  - Frontend: 7 Vitest tests passed (`frontend/src/app/features/treatment-plans/treatment-plans.spec.ts`); 36 total frontend tests passed across 5 suites; `ng build` succeeded.
  - Test matrix (`tests/tests-002.md`): 34 Pass, 0 Partial, 0 Fail, 3 Not Run (`T20` related Sessions display, `T29` and `T30` payment-lock rules blocked until Spec 006 is implemented).
- Database migrations: `npx prisma migrate status` confirms all 4 migrations are applied and the `dental_clinic` database schema is up to date.

## In Progress

- Reviewing project documentation for implementation readiness.
- Checking consistency between specifications, test cases, architecture, and project instructions.

## Next

1. Define the requirements and answer decisions D1-D9 in Spec 006, then approve it and write its test cases.
2. Implement Treatment Plan Lifecycle Management (Spec 003), then sessions, payments, and file closure (Spec 006).

## Blocked / Waiting

- Closing patient files (Spec 001 R12, AC16-AC18) waits for the approval of Spec 006.
- Treatment Plan Details View related Sessions (`tests/tests-002.md` T20) and payment-lock rules (`T29`, `T30`) wait for Spec 006 (`TreatmentSession` and `Payment` models).

## Open Questions

- Spec 006: decisions D1-D9.
- Spec 001 has no message for: a patient that does not exist and deleting without confirming the mistake. The proposed texts are in `backend/src/patients/patient.messages.ts`.
- Spec 001 does not say whether `Sara Ali` and `sara ali` are the same name. The code treats them as different.
