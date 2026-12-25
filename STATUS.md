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
  - Backend: 47 Vitest tests passed on PostgreSQL. They cover AC1-AC15, AC19, and AC20 (T01-T15, T19, T20).
  - Frontend: 6 Vitest tests passed.
  - `prisma migrate` has not been run yet. The tests applied the migration SQL directly.
- Reviewed and approved the Spec 001 implementation.
- Implemented Spec 004 (Doctor Management): `backend/` and `frontend/`, plus Prisma schema and migration (`20261225000000_add_doctors`).
  - Backend: 20 Vitest tests passed on PostgreSQL (`backend/test/doctors.spec.ts`).
  - Frontend: 16 Vitest tests passed (`frontend/src/app/features/doctors/doctors.spec.ts`).
  - Test matrix (`tests/tests-004.md`): 17 Pass, 0 Partial, 0 Fail, 0 Not Run (`T1`–`T17`).
  - `npx prisma migrate status` confirms all 2 migrations are applied and the `dental_clinic` database schema is up to date.

## In Progress

- Reviewing project documentation for implementation readiness.
- Checking consistency between specifications, test cases, architecture, and project instructions.

## Next

1. Define the requirements and answer decisions D1-D9 in Spec 006, then approve it and write its test cases.
2. Implement Predefined Treatment Management (Spec 005).
3. Implement Treatment Plans (Specs 002 and 003), then sessions, payments, and file closure (Spec 006).

## Blocked / Waiting

- Closing patient files (Spec 001 R12, AC16-AC18) waits for the approval of Spec 006.

## Open Questions

- Spec 006: decisions D1-D9.
- Spec 001 has no message for: a patient that does not exist and deleting without confirming the mistake. The proposed texts are in `backend/src/patients/patient.messages.ts`.
- Spec 001 does not say whether `Sara Ali` and `sara ali` are the same name. The code treats them as different.
