# Technical Architecture — Dental Clinic Management System

## 1. Purpose and Implementation Status

This document defines the technical architecture of the **Dental Clinic Management System**, a multi-tenant SaaS platform for small and medium-sized dental clinics (1–4 doctors).

> **Status Labels:** The labels **Confirmed**, **Implemented**, **Undecided**, **Planned**, and **Future Scope** describe the status of individual architectural decisions, components, and design elements. They do not represent overall project progress, which is tracked in `STATUS.md`.

The architecture described below documents the current technical structure and the planned design for upcoming implementation.

---

## 2. Technology Stack (**Confirmed**)

| Layer                  | Technology                                                                        | Status        |
| ---------------------- | --------------------------------------------------------------------------------- | ------------- |
| **Repository**         | Monorepo (Backend and Frontend in separate directories inside one Git repository) | **Confirmed** |
| **Backend Framework**  | Node.js + NestJS + TypeScript                                                     | **Confirmed** |
| **API Style**          | REST API (JSON)                                                                   | **Confirmed** |
| **Request Validation** | Zod                                                                               | **Confirmed** |
| **Database**           | PostgreSQL                                                                        | **Confirmed** |
| **ORM & Migrations**   | Prisma + Prisma Migrate                                                           | **Confirmed** |
| **Frontend Framework** | Angular + TypeScript                                                              | **Confirmed** |
| **Testing**            | Vitest (for both Backend and Frontend)                                            | **Confirmed** |

---

## 3. System Overview & Monorepo Folder Structure (**Planned**)

The system follows a three-tier web architecture: an **Angular** single-page web application communicates over a **REST API** with a modular **NestJS** backend, which persists clinic-isolated data in **PostgreSQL** via **Prisma**.

Existing project-brain documentation (`CLAUDE.md`, `docs/`, `specs/`, `tests/`, `STATUS.md`, `EVIDENCE.md`) remains at the repository root. Planned application directories live alongside them:

```text
dental-clinic-brain/
├── docs/                    # Existing project documentation (PRODUCT, FEATURES, ADRs, ARCHITECTURE)
├── specs/                   # Existing feature specifications (001–006, ...)
├── tests/                   # Existing acceptance test matrices (tests-002.md, ...)
├── backend/                 # Existing NestJS application
│   ├── prisma/
│   │   ├── schema.prisma    # Existing Prisma schema
│   │   └── migrations/      # Existing Prisma Migrate history
│   ├── src/
│   │   ├── common/          # Existing ZodValidationPipe, ClinicContext, dev-only guard
│   │   ├── prisma/          # Existing PrismaModule & PrismaService
│   │   ├── patients/        # Existing PatientsModule (Spec 001)
│   │   ├── doctors/         # Existing DoctorsModule (Spec 004)
│   │   ├── treatments/      # Existing TreatmentsModule (Spec 005)
│   │   ├── treatment-plans/ # Existing TreatmentPlansModule (Spec 002 implemented; Spec 003 planned)
│   │   ├── app.module.ts
│   │   └── main.ts
│   └── test/                # Existing Vitest unit & integration tests
└── frontend/                # Existing Angular application
    └── src/app/
        ├── core/            # Existing HTTP interceptors, clinic context, theme service
        ├── shared/          # Planned responsive UI components, USD formatting, pagination
        └── features/        # Existing patients/, doctors/, treatments/, and treatment-plans/
```

- **Undecided:** Monorepo workspace tooling (e.g., `npm`/`pnpm` workspaces vs. independent `package.json` files inside `backend/` and `frontend/`).

---

## 4. Backend Architecture & Module Responsibilities (**Planned**)

The backend is a single NestJS application organized into cross-cutting infrastructure and feature modules.

### Cross-Cutting Infrastructure (**Planned**)

- **`PrismaModule`:** Global database module wrapping `PrismaClient`, connection lifecycle hooks, and transaction helpers.
- **`ClinicContext` Boundary:** Abstract request-scoped clinic context providing `clinicId` to feature services (see Section 7).
- **`ZodValidationPipe`:** Request-level NestJS pipe validating incoming `@Body()`, `@Param()`, and `@Query()` payloads against Zod schemas (input schema validation only; see Section 8).

### Current or Near-Term Feature Modules (**Existing/Planned Modules**)

- **`PatientsModule` (Implemented) ([001-patient-management.md](file:///C:/dental-clinic-brain/specs/001-patient-management.md)):**
  - Patient creation, viewing, and updating within the shared clinic account (`R9`, `R10`, `R13`).
  - Full Name normalization: trims leading/trailing spaces and collapses consecutive spaces (`R2`).
  - Country-code phone validation according to the selected country's numbering rules (`R3`).
  - Duplicate patient detection based on `(Full Name, Phone Number)` within the same clinic (`R7`).
  - Partial name and phone number search (`R8`).
  - Mistake-only permanent deletion (`R11`).
  - Patient file closure checks ensuring no incomplete treatment sessions or outstanding payment balances remain (`R12`).
  - Immutable `Created At` timestamp (`R14`).
- **`DoctorsModule` (Implemented):**
  - Manages clinic doctor records (`Name`, `Phone`, `Specialty` free-text, system-generated `Created At`), supporting edits to `Name`, `Phone`, and `Specialty` (deletion and deactivation are out of scope).
- **`TreatmentsModule` (Implemented):**
  - Manages clinic predefined treatments (`Name` unique within the same clinic, `Description` ≤ 1,000 characters, `Price > 0` with two decimal places); editing `Price` applies only to newly created Treatment Plans and does not affect existing plans (deletion and activation/deactivation are out of scope).
- **`TreatmentPlansModule` (Spec 002 Implemented; Spec 003 Planned) ([002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md) & [003-treatment-plan-lifecycle-management.md](file:///C:/dental-clinic-brain/specs/003-treatment-plan-lifecycle-management.md)):**
  - Plan creation with `Full Cost` snapshot, integer `Discount` (`0`–`50%`), and Round Half Up `Final Cost` calculation in USD (`R21`–`R23`).
  - Paginated List View (`10` plans/page, newest first by `Created At`, no search/filter/sort) and Details View (`9` core fields; related Sessions section awaits `SessionsModule`) (`R32`–`R35`).
  - Update locking: immutable `Patient`, `Responsible Doctor`, `Created At`; `Description`, `Treatment`, and `Discount` editable on `Active` plans, with `Cancelled` and `Completed` plans read-only (`R36`–`R40`); locking `Treatment` and `Discount` once ≥ 1 payment exists awaits `PaymentsModule`.
  - Lifecycle management (Spec 003 — Planned): Cancel `Active` plans with mandatory reason (`1`–`500` chars) and append-only immutable `CancellationHistory`, and Reactivate `Cancelled` plans back to `Active` while blocking direct `Cancelled → Completed` transitions (`R41`–`R49`).

### Future Feature Modules (**Future Scope**)

- **`SessionsModule`:** Treatment sessions per [ADR-002](file:///C:/dental-clinic-brain/docs/decisions/ADR-002-treatment-plan-structure.md) (spec pending).
- **`PaymentsModule`:** Session-level payments, remaining balance redistribution, and automatic `Completed` transition per `ADR-002` and `R26` (spec pending).
- **`AuthenticationModule`:** JWT-based clinic login replacing the temporary dev context provider.
- **`ClinicModule`:** Clinic registration and account management.
- **`SystemAdminModule`:** Platform-level clinic administration.

---

## 5. Frontend Architecture & Feature Organization (**Planned**)

- **Platform & Experience (**Confirmed**):** Web application only, responsive across desktop and mobile, **English only**, supporting **Light Mode and Dark Mode** (`R15`).
- **Planned Organization:**
  - `core/`: HTTP API client, auth/dev-context interceptor (attaching temporary dev header in non-production dev/test, or JWT bearer token in future), and Light/Dark theme service.
  - `shared/`: Responsive layout shell, pagination control (`10` items/page), USD 2-decimal formatting, and form validation feedback helpers (preserving entered form data on validation failure per `R25`).
  - `features/`: Feature areas aligned with backend modules (`patients`, `doctors`, `treatments`, `treatment-plans`, and future `sessions`/`payments`).
- **Undecided:** Angular UI/CSS library (e.g., Tailwind CSS vs. Angular Material) and standalone-component vs. NgModule convention.

---

## 6. Core Data Entities & Relationships

The following entities and relationships are supported by [ADR-001](file:///C:/dental-clinic-brain/docs/decisions/ADR-001-clinic-account-model.md), [ADR-002](file:///C:/dental-clinic-brain/docs/decisions/ADR-002-treatment-plan-structure.md), and Specifications `001`–`003`:

```mermaid
erDiagram
    CLINIC ||--o{ DOCTOR : "has"
    CLINIC ||--o{ PATIENT : "has"
    CLINIC ||--o{ PREDEFINED_TREATMENT : "defines"
    CLINIC ||--o{ TREATMENT_PLAN : "owns"
    PATIENT ||--o{ TREATMENT_PLAN : "receives"
    DOCTOR ||--o{ TREATMENT_PLAN : "responsible for"
    PREDEFINED_TREATMENT ||--o{ TREATMENT_PLAN : "selected for"
    TREATMENT_PLAN ||--o{ CANCELLATION_HISTORY : "records"
    TREATMENT_PLAN ||--o{ TREATMENT_SESSION : "contains (future)"
    TREATMENT_SESSION ||--o| PAYMENT : "records 0..1 (future)"
```

- **Confirmed Core Entities:** `Clinic`, `Patient`, `Doctor`, `PredefinedTreatment`, `TreatmentPlan` (implemented in `backend/prisma/schema.prisma` with `TreatmentPlanStatus` `Active | Completed | Cancelled`, `fullCost` snapshot, integer `discountPercent`, `finalCost`, `description`, `createdAt`), and `CancellationHistory` (Spec 003 planned: append-only `reason` + `createdAt`).
- **Future Scope Entities:** `TreatmentSession` and `Payment` (per `ADR-002`; detailed schema and rules deferred to future specifications).

---

## 7. Multi-Tenancy & Clinic Context

### Production Target (**Confirmed Principle / Future Scope Implementation**)

- Every clinic-owned record (`Patient`, `Doctor`, `PredefinedTreatment`, `TreatmentPlan`) is scoped by `clinic_id`.
- In the eventual authenticated system, the backend must derive `clinicId` strictly from the authenticated clinic identity (JWT in future `AuthenticationModule`) and must **never** trust a `clinicId` supplied by the frontend.
- Cross-clinic queries or references are rejected with exact isolation messages (`M10`, `M11`, `M23`, `M39`, `M40`).

### Temporary Development & Testing Mechanism (**Planned — Temporary Only**)

- **Purpose:** Enable feature development and **tenant-scoped query testing** before `AuthenticationModule` is implemented.
- **Security Boundaries:**
  - The proposed `X-Clinic-Id` header is strictly a **temporary development/testing mechanism only**.
  - Validating that a clinic exists in PostgreSQL **does not authenticate or authorize the caller** and **does not provide production-level tenant security**.
  - **Tenant-scoped query testing** (verifying that Prisma queries and cross-clinic checks filter by `clinicId`) is distinct from **authenticated tenant access** (deriving `clinicId` from a verified JWT).
  - This mechanism **must not be enabled in production** (disabled/rejected when running in production).
  - Feature services depend **only** on an abstract `ClinicContext` interface—never directly on `X-Clinic-Id` or HTTP headers—so `JwtAuthGuard` can later populate `ClinicContext` from verified JWT claims without modifying feature business rules.

---

## 8. High-Level Data Flow & Validation Responsibilities

Requests flow from the **Angular** UI → **NestJS** Controller → `ZodValidationPipe` → Feature Service (with `ClinicContext`) → **Prisma** → **PostgreSQL**, returning JSON data or specification-defined messages (`M1`–`M47`).

Responsibilities are separated across four layers (**Planned**):

1. **Input Validation (`ZodValidationPipe` + Zod schemas):** Validates request input schemas only (required/optional fields, types, string lengths, numeric ranges, and format checks) on `@Body()`, `@Param()`, and `@Query()`.
2. **Business Rules (Feature Services / Domain Logic):** Enforces domain and state-dependent rules (e.g., Round Half Up `Final Cost`, payment-based locking of `Treatment`/`Discount`, `Cancelled`/`Completed` read-only protections, file closure preconditions, mistake-only deletion rules).
3. **Database-Dependent Checks (Feature Services + Prisma queries):** Performs existence checks, duplicate detection (`(Full Name, Phone Number)` for Patients, uniqueness for Doctors/Treatments), and session/payment existence checks.
4. **Tenant Isolation (`ClinicContext` + Scoped Data-Access Logic):** Scopes all Prisma reads and writes by `clinicId` from `ClinicContext` and rejects cross-clinic access (`M10`, `M11`, `M23`, `M39`, `M40`).

- **Constraint (**Confirmed**):** Do not use `class-validator` or `class-transformer`.

---

## 9. Testing Strategy & Database Migrations (**Confirmed Tooling / Planned Structure**)

- **Testing (`Vitest`):**
  - **Backend:** Unit tests for pure domain logic (e.g., Round Half Up cost calculation, discount boundaries, name normalization, editability/status transition guards) and integration/API tests against PostgreSQL verifying tenant-scoped queries, cross-clinic rejection, and acceptance criteria (e.g., [tests-002.md](file:///C:/dental-clinic-brain/tests/tests-002.md)) using the temporary `ClinicContext` test helper.
  - **Frontend:** Component and service tests in Vitest verifying form validation, form data preservation on error, pagination, and Light/Dark mode behavior.
  - Do not use Jest.
- **Database Migrations (`Prisma Migrate`):**
  - All PostgreSQL schema changes are managed with Prisma Migrate (`prisma migrate dev` locally, `prisma migrate deploy` in deployed environments), preserving immutable snapshots (`FullCost`, `CreatedAt`) and append-only `CancellationHistory`.

---

## 10. How to Add a New Feature (**Confirmed**)

Every new feature must follow the project's Spec-Driven Development workflow:

```text
Spec (specs/) → Tests (tests/) → Implementation Plan → Code (backend/ & frontend/) → Verification (Vitest + AC check + STATUS/EVIDENCE)
```

- Rely strictly on documented project files (`CLAUDE.md`, `PRODUCT.md`, `FEATURES.md`, ADRs, `specs/`, `tests/`).
- Do not invent undocumented business rules or silently resolve document conflicts; stop and ask when missing information affects correctness.

---

## 11. Open Decisions, Conflicts, and Future Scope

- **Documentation Status & Known Conflicts:**
  - [001-patient-management.md](file:///C:/dental-clinic-brain/specs/001-patient-management.md): **Confirmed aligned** with shared clinic account permissions, no separate Admin/Owner/Doctor authorization roles, and English-only interface (`R15`, while `R1` preserves Arabic/English letters for patient-name input).
  - [PRODUCT.md](file:///C:/dental-clinic-brain/docs/PRODUCT.md): Users table (lines 25–26) still lists `"Clinic Owner / Account Holder"` and `"Doctors (1–4)"` labels, though line 28 clarifies they share one clinic account (`ADR-001`).
  - [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md): High-level overview of initial MVP features; detailed rules for all features live in `specs/001`–`005`.
- **Open Ambiguities & Undecided Technical Choices:**
  - **Monorepo Workspace Tooling:** `npm`/`pnpm` workspaces vs. independent `package.json` files.
  - **Angular UI Library:** Tailwind CSS vs. Angular Material (or plain CSS).
  - **REST Envelope Format:** Exact error and pagination JSON response shape.
- **Future Scope:** `SessionsModule`, `PaymentsModule`, `AuthenticationModule` (JWT), `ClinicModule`, `SystemAdminModule`, plus WhatsApp reminders, patient attachments, dental chart, and patient history page ([FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md)).
