# Feature Specification 004: Doctor Management

**Status**: approved · **Owner**: Noor · **Decisions:** `ADR-001`

**Related Architecture:** [ARCHITECTURE.md](file:///C:/dental-clinic-brain/docs/ARCHITECTURE.md) (`ClinicContext` multi-tenancy boundary)

## 1. North Star / Goal

Enable users sharing the clinic account to register and maintain the clinic's doctor records so that doctors can be selected as Responsible Doctors when creating Treatment Plans.

---

## 2. Scope & Users

- **Users & Permissions:** Every clinic uses one shared account (`ADR-001`, Spec 002 `R16`). All users accessing the clinic's shared account have equal permissions; there are no separate Admin, Owner, or Doctor login accounts or role-based permissions.
- **Multi-Tenancy:** Every doctor record belongs to one clinic and is accessed through the abstract `ClinicContext` boundary without an authentication dependency. Cross-clinic access and references are rejected.
- **User Interface:** Web application only, responsive on desktop and mobile, English interface and English user-facing messages only, supporting Light Mode and Dark Mode.
- **Supported Operations:** Create a doctor, view the clinic's doctors, view doctor details, and update an existing doctor's information.

---

## 3. User Stories

- **US17 (Create Doctor):** As a clinic user, I want to register a doctor record with a name, phone number, and specialty through the clinic's shared account, so that the doctor can be assigned to patient treatment plans.
- **US18 (View Doctors List):** As a clinic user, I want to view all doctors belonging to my clinic, so that I can see the clinic's registered doctors.
- **US19 (View Doctor Details):** As a clinic user, I want to open a doctor's details view, so that I can review the doctor's information and creation timestamp.
- **US20 (Update Doctor Information):** As a clinic user, I want to update a doctor's name, phone number, or specialty, so that clinic doctor records remain accurate.

---

## 4. Data Fields

| Field | Required | Editable on Update | Notes |
|---|---|---|---|
| **Name** | Yes | Yes | Must be unique within the same clinic (`R53`). |
| **Phone** | Yes | Yes | Doctor's phone number; follows Spec 001 `R3` phone validation rules. |
| **Specialty** | Yes | Yes | Free-text value (not a predefined selection). |
| **Created At** | System-set | No (Immutable) | Automatically generated upon creation; cannot be manually entered or modified (`R54`). |

---

## 5. Business Rules

### Shared Rules Referenced

The following rules are defined in [001-patient-management.md](file:///C:/dental-clinic-brain/specs/001-patient-management.md) and [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md) and apply here without redefinition:

- **R3 — Required Phone Number (Spec 001):** Phone Number is required; phone numbers from all countries are supported via country-code selection, auto-displayed calling code, country-specific local numbering validation, optional leading `+`, and digits entered without spaces or hyphens (`M6` for invalid phone).
- **R16 — Shared Clinic Account (Spec 002):** Clinic Owner and doctors share one clinic account (`ADR-001`).
- **R25 — Form Data Preservation (Spec 002):** When creation or update validation fails, keep the form open and preserve all values entered by the user.

### Doctor Management Rules

- **R50 — Clinic Data Isolation:** Every doctor record belongs to one clinic. Each clinic can only view, create, and update its own doctors via `ClinicContext`. Non-existent doctor access is rejected with `M55`, and cross-clinic access is rejected with `M56` without exposing another clinic's data.
- **R51 — Required Doctor Fields & Phone Format:** `Name` (`M49`), `Phone` (`M50`), and `Specialty` (`M51`) are all required on creation and update. Blank or whitespace-only values for any required field must be rejected. `Phone` must also satisfy Spec 001 `R3` (`M6`).
- **R52 — Specialty Free-Text Input:** `Specialty` is entered as free text and is not restricted to a predefined list.
- **R53 — Doctor Name Normalization & Uniqueness Within Clinic:** Before uniqueness comparison, `Name` is normalized by trimming leading and trailing whitespace, collapsing consecutive internal spaces into a single space, and comparing English letters case-insensitively. Two doctors in the same clinic must not have the same normalized `Name` (`M52`), even if their `Phone` numbers differ (e.g., `"Dr. Omar"`, `" dr. omar "`, and `"Dr.  Omar"` are duplicates). Another clinic may have a doctor with the same `Name`. This rule applies on both creation and update (excluding the doctor being updated).
- **R54 — Created At System-Generated & Immutable:** `Created At` is generated automatically by the system when a doctor record is created. Users cannot manually enter `Created At` on creation or modify it on update (`M57`).
- **R55 — View Clinic Doctors, Ordering & Empty State:** Users sharing the clinic account can view all doctors belonging to their clinic sorted alphabetically by `Name` (A–Z), without pagination, and open any doctor's details (`Name`, `Phone`, `Specialty`, `Created At`). If the clinic has no doctors, the list view opens normally and displays `M54`.
- **R56 — Update Doctor Information:** Users sharing the clinic account can update `Name`, `Phone`, and `Specialty` on an existing doctor belonging to the current clinic (`M53`), subject to `R51` and `R53`.
- **R57 — No Deletion or Activation/Deactivation:** Doctors cannot be deleted, activated, or deactivated in this version.
- **R58 — Integration with Treatment Plan Management:** Registered doctors are available for selection as `Responsible Doctor` when creating Treatment Plans in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md). Empty doctor list handling during Treatment Plan creation is defined in Spec 002 (`R29`, `M19`).

---

## 6. Exact Messages

All system messages are displayed in English.

| ID | Trigger / Context | Exact Message |
|---|---|---|
| **M48** | Doctor created successfully | `Doctor created successfully.` |
| **M49** | Doctor `Name` is missing or blank | `Doctor name is required.` |
| **M50** | Doctor `Phone` is missing or blank | `Doctor phone is required.` |
| **M51** | Doctor `Specialty` is missing or blank | `Doctor specialty is required.` |
| **M52** | Duplicate doctor `Name` in the same clinic | `A doctor with this name already exists in this clinic.` |
| **M53** | Doctor updated successfully | `Doctor information updated successfully.` |
| **M54** | Clinic has no doctors (List View empty state) | `No doctors have been added to this clinic yet.` |
| **M55** | Requested doctor does not exist | `The requested doctor could not be found.` |
| **M56** | Requested doctor belongs to another clinic | `You do not have permission to access this doctor.` |
| **M57** | User attempts to manually set or modify `Created At` | `Created At is system-generated and cannot be manually set or changed.` |

---

## 7. Acceptance Criteria

Each criterion is testable and evaluated as **PASS** or **FAIL**.

#### AC52 — Create Doctor with Valid Required Fields
- **Given** a clinic has no doctor named `"Dr. Omar"`
- **When** a clinic user creates a doctor with `Name = "Dr. Omar"`, `Phone = "+962791234567"`, and `Specialty = "Endodontics"`
- **Then** the doctor is saved within the current clinic with a system-generated `Created At` timestamp, and `M48` is displayed.

#### AC53 — Reject Missing Required Fields and Preserve Form Data
- **Given** a clinic user is creating or updating a doctor
- **When** the user submits (a) blank `Name`, (b) blank `Phone`, or (c) blank `Specialty` (tested separately)
- **Then** the action is rejected with `M49` (a), `M50` (b), or `M51` (c), the form stays open, and all other entered values remain preserved.

#### AC54 — Enforce Doctor Name Uniqueness Within Clinic
- **Given** Clinic A already has a doctor named `"Dr. Omar"` with `Phone = "+962791234567"`, and Clinic B has no doctor named `"Dr. Omar"`
- **When** Clinic A attempts to create another doctor with `Name = "Dr. Omar"` and a different `Phone = "+962780000000"`
- **Then** creation is rejected with `M52`;
- **And when** Clinic B creates a doctor with `Name = "Dr. Omar"`, creation succeeds with `M48`.

#### AC55 — Reject Manual Created At Override
- **Given** a clinic user is creating or updating a doctor
- **When** the user attempts to manually supply or change `Created At`
- **Then** the request is rejected with `M57` and `Created At` remains system-controlled.

#### AC56 — View Clinic Doctors List (Sorted A–Z, No Pagination) & Empty State
- **Given** Clinic A has 0 doctors
- **When** a user in Clinic A opens the Doctors List View
- **Then** the page opens normally and displays `M54`;
- **And given** Clinic A has `"Dr. Zaid"` and `"Dr. Ali"` and Clinic B has `"Dr. Mona"`, when Clinic A opens the Doctors List View, only Clinic A's doctors are displayed on a single unpaginated list ordered alphabetically by `Name` (`"Dr. Ali"`, then `"Dr. Zaid"`).

#### AC57 — View Doctor Details
- **Given** Clinic A has doctor `"Dr. Omar"` (`Phone = "+962791234567"`, `Specialty = "Endodontics"`)
- **When** a user in Clinic A opens `"Dr. Omar"`'s Details View
- **Then** `Name`, `Phone`, `Specialty`, and `Created At` are displayed.

#### AC58 — Reject Non-Existent and Cross-Clinic Doctor Access
- **Given** a user in Clinic A requests Details View or Update for (a) a non-existent doctor ID, or (b) a doctor belonging to Clinic B
- **When** the system processes the request
- **Then** the request is rejected with `M55` for (a) and `M56` for (b), and no data from Clinic B is exposed.

#### AC59 — Update Doctor Information Successfully
- **Given** Clinic A has doctor `"Dr. Omar"` with `Created At = "2026-12-01T10:00:00Z"`
- **When** a user updates `Name = "Dr. Omar Ahmad"`, `Phone = "+962799999999"`, and `Specialty = "General Dentistry"`
- **Then** the updated values are saved, `Created At` remains `"2026-12-01T10:00:00Z"`, and `M53` is displayed.

#### AC60 — Enforce Name Uniqueness on Update
- **Given** Clinic A has two doctors: `"Dr. Omar"` and `"Dr. Lina"`
- **When** a user updates `"Dr. Lina"`'s `Name` to `"Dr. Omar"`
- **Then** the update is rejected with `M52` and `"Dr. Lina"` remains unchanged;
- **And when** a user updates `"Dr. Lina"`'s `Phone` while keeping `Name = "Dr. Lina"`, the update succeeds with `M53`.

#### AC61 — Doctor Deletion and Activation/Deactivation Unavailable
- **Given** a doctor record exists in Clinic A
- **When** reviewing available doctor operations
- **Then** no delete, activate, or deactivate operation is provided for doctor records (`R57`).

#### AC73 — Doctor Name Normalization & Case-Insensitive Uniqueness Edge Cases
- **Given** Clinic A has a doctor named `"Dr. Omar"`
- **When** a user attempts to create a doctor with `Name = " dr. omar "` (leading/trailing spaces and lowercase) or `Name = "Dr.  Omar"` (consecutive internal spaces)
- **Then** creation is rejected with `M52` and entered form data is preserved;
- **And when** a user updates `"Dr. Omar"`'s `Specialty` while keeping `Name = "Dr. Omar"`, the update succeeds with `M53`.

#### AC74 — Doctor Phone Validation Using Spec 001 R3 Rules
- **Given** a clinic user is creating or updating a doctor with valid `Name` and `Specialty`
- **When** the user enters a phone number that violates Spec 001 `R3` (e.g., contains spaces/hyphens or fails the selected country's numbering rules)
- **Then** the action is rejected with Spec 001 `M6` (`Please enter a valid phone number.`), the form stays open, and entered values remain preserved.

---

## 8. Out of Scope

- Deleting doctor records.
- Activating or deactivating doctor records.
- Separate doctor login accounts or doctor-specific authorization roles (`ADR-001`).
- Appointment booking or doctor scheduling.
- Additional doctor fields not supported by documented requirements.

---

## 9. Related References

- `Decisions: ADR-001`
- [CLAUDE.md](file:///C:/dental-clinic-brain/CLAUDE.md)
- [PRODUCT.md](file:///C:/dental-clinic-brain/docs/PRODUCT.md)
- [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md)
- [ARCHITECTURE.md](file:///C:/dental-clinic-brain/docs/ARCHITECTURE.md)
- [ADR-001-clinic-account-model.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-001-clinic-account-model.md)
- [001-patient-management.md](file:///C:/dental-clinic-brain/specs/001-patient-management.md)
- [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md)
