# Project Status

**Last Updated Date:** 2026-12-22

## Done
- Completed product discovery documentation.
- Documented ADR-001 (Clinic Account Model) and ADR-002 (Treatment Plan Structure).
- Created five feature specifications (001–005).
- Prepared test documentation for the five feature specifications.
- Created and agreed on the technical architecture (ARCHITECTURE.md).
- Updated the feature implementation skill with explicit approval and verification rules.
- Updated the project README.
- Implemented Spec 001 (Patient Management), except closing patient files: `backend/` and `frontend/`.
  - Backend: 47 Vitest tests passed on PostgreSQL. They cover AC1-AC15, AC19, and AC20 (T01-T15, T19, T20).
  - Frontend: 6 Vitest tests passed.
  - `prisma migrate` has not been run yet. The tests applied the migration SQL directly.

## In Progress
- Reviewing the Spec 001 code before the first commit.
- Reviewing the draft of Spec 006 (Sessions, Payments, and Patient File Closure).
- Reviewing project documentation for implementation readiness.
- Checking consistency between specifications, test cases, architecture, and project instructions.

## Next
1. Review and approve the Spec 001 code.
2. Answer decisions D1-D9 in Spec 006, then approve it and write its test cases.
3. Implement Doctor Management (Spec 004).
4. Implement Predefined Treatment Management (Spec 005).
5. Implement Treatment Plans (Specs 002 and 003), then sessions, payments, and file closure (Spec 006).

## Blocked / Waiting
- Closing patient files (Spec 001 R12, AC16-AC18) waits for the approval of Spec 006.

## Open Questions
- Spec 006: decisions D1-D9.
- Spec 001 has no message for: a patient that does not exist, deleting without confirming the mistake, and deleting a patient with treatment plans. The proposed texts are in `backend/src/patients/patient.messages.ts`.
- Spec 001 does not say whether `Sara Ali` and `sara ali` are the same name. The code treats them as different.
