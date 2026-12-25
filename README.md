# Dental Clinic Management System

A SaaS platform designed to help small and medium-sized dental clinics manage their daily operations in one place.

## Project Overview

The Dental Clinic Management System helps dental clinics organize patient records, doctors, treatment plans, treatment sessions, and payments.

The system aims to reduce reliance on manual processes and make it easier to track treatment progress, completed treatments, and outstanding balances.

## Target Customers

Small and medium-sized dental clinics with one to four doctors.

## Account Model

Each clinic uses one shared account to access and manage its information.

- The clinic owner and doctors use the same clinic account.
- Doctors are managed as records within the clinic.
- Doctors do not have separate login accounts in the current version.
- Each clinic's data is isolated from other clinics.

## Main Features

1. **Patient Management**
   - Create and manage patient records.
   - View and search patients by name or phone number.
   - Update patient information.
   - Maintain patient records within the clinic.

2. **Treatment Plan & Session Management**
   - Create treatment plans for existing patients.
   - Assign responsible doctors.
   - Organize treatments into one or more sessions.
   - Record completed treatments and payments.
   - Track total payments and remaining balances.

3. **Doctor Management**
   - Manage doctor records within the clinic.

4. **Predefined Treatment Management**
   - Manage the clinic's predefined treatments and their prices.

## Technology Stack

According to the approved technical architecture:

| Area | Technology |
|---|---|
| Backend | Node.js, NestJS, TypeScript |
| Frontend | Angular, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Request Validation | Zod |
| Automated Testing | Vitest |
| API | REST API (JSON) |

## Project Structure

```text
dental-clinic-brain/
├── backend/
├── frontend/
├── .claude/
│   └── skills/
├── docs/
│   ├── decisions/
│   ├── PRODUCT.md
│   ├── FEATURES.md
│   └── ARCHITECTURE.md
├── specs/
│   ├── 001-patient-management.md
│   ├── 002-treatment-plan-management.md
│   ├── 003-treatment-plan-lifecycle-management.md
│   ├── 004-doctor-management.md
│   ├── 005-predefined-treatment-management.md
│   └── 006-session-payment-and-file-closure.md (draft)
├── tests/
│   ├── tests-001.md
│   ├── tests-002.md
│   ├── tests-003.md
│   ├── tests-004.md
│   └── tests-005.md
├── CLAUDE.md
├── STATUS.md
├── EVIDENCE.md
└── README.md
```

## Project Documentation

| File | Description |
|---|---|
| `CLAUDE.md` | Instructions for AI-assisted project work |
| `STATUS.md` | Current project progress |
| `EVIDENCE.md` | Supporting project evidence |
| `docs/PRODUCT.md` | Product vision, goals, and target users |
| `docs/FEATURES.md` | Overview of the main product features |
| `docs/ARCHITECTURE.md` | Technical architecture and technology decisions |
| `docs/decisions/` | Architecture Decision Records (ADRs) |
| `specs/` | Detailed feature specifications and acceptance criteria |
| `tests/` | Test cases linked to feature specifications |

## Development Workflow

The project follows a specification-driven development workflow:

1. Review the relevant project documentation.
2. Review the feature specification and acceptance criteria.
3. Review the corresponding test cases.
4. Prepare an implementation plan.
5. Obtain approval before implementation.
6. Implement according to the approved plan.
7. Run automated tests and verify acceptance criteria.
8. Update project status and supporting evidence.

## Run the App Locally

Requirements: Node.js 22.22.3 or later in version 22, or 24.15 or later in version 24, and PostgreSQL.

1. Create two empty databases: `dental_clinic` and `dental_clinic_test`.
2. In `backend/`, copy `.env.example` to `.env` and set your PostgreSQL user and password.
3. Start the backend:

   ```bash
   cd backend
   npm install
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   npm run start:dev
   ```

4. In a second terminal, start the frontend, then open http://localhost:4200:

   ```bash
   cd frontend
   npm install
   npm start
   ```

Run the tests with `npm test` in each folder. The backend tests erase the `dental_clinic_test` database.

There is no login yet. In development the app opens as "Clinic A". To open it as "Clinic B", set `devClinicId` to `2` in `frontend/src/environments/environment.development.ts`.

## Current Project Status
**Implementation Status**

- **Patient Management (Spec 001):** Implemented, except for patient file closure.
- **Treatment Plan Management (Spec 002):** Implemented (except Spec 006-dependent related sessions display and post-payment locking).
- **Doctor Management (Spec 004):** Implemented.
- **Predefined Treatment Management (Spec 005):** Implemented.
- **Other Features:** Not yet implemented.

For the latest progress, see [STATUS.md](STATUS.md).
