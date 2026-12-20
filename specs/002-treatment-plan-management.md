# Feature Specification 002: Treatment Plan Management

**Status**: approved · **Owner**: Noor · **Decisions:** `ADR-001`, `ADR-002`

## 1. North Star / Goal

Enable the Clinic Owner and doctors to create, view, and update patient treatment plans through the clinic's shared account with strict clinic data isolation, validated selections, locked predefined treatment price snapshots, accurate Round Half Up USD calculations, and clear read-only protections.

---

## 2. User Stories

- **US7 (Create):** As a Clinic Owner or doctor, I want to create a treatment plan for an existing patient with one responsible doctor, one predefined treatment, an optional description, and an optional percentage discount, so that the clinic has a clear record of the planned treatment and agreed cost.
- **US8 (Price Snapshot & Calculation):** As a Clinic Owner or doctor, I want the system to snapshot the treatment's predefined price as a read-only Full Cost and calculate the rounded Final Cost in USD, so that future price list changes do not alter existing patient agreements.
- **US9 (View List):** As a Clinic Owner or doctor, I want to view a paginated list of all treatment plans belonging to my clinic—ordered newest first with Patient Name, Responsible Doctor Name, Status, and a details action—so that I can quickly browse and open any plan.
- **US10 (View Details):** As a Clinic Owner or doctor, I want to open a treatment plan's details to view all nine core plan fields and its related sessions, while blocking access to non-existent or other clinics' plans, so that patient care and clinic data remain accurate and isolated.
- **US11 (Update):** As a Clinic Owner or doctor, I want to update an Active treatment plan's description both before and after payments exist, and update its treatment or discount only before any payment is recorded, while keeping immutable fields and Cancelled or Completed plans read-only, so that clinical notes stay current without compromising financial or historical integrity.
- **US12 (Validation Feedback):** As a Clinic Owner or doctor, I want clear empty-state and validation messages that keep my entered form data intact when validation fails, so that I can fix errors without re-entering the form.

---

## 3. Data Fields & Editability Matrix

### 3.1 Core Treatment Plan Fields

| Field | Required | Initial Value on Create | List View | Details View |
|---|---|---|---|---|
| **Patient** | Yes | Selected from current clinic's patients | Patient Name | Shown |
| **Responsible Doctor** | Yes | Selected from current clinic's doctors | Responsible Doctor Name | Shown |
| **Treatment** | Yes | Selected from current clinic's predefined treatments | — | Shown |
| **Description** | No | User input (0–1,000 characters) or blank | — | Shown (or `M38` if blank) |
| **Full Cost** | System-set | Read-only snapshot of selected treatment's price (USD, 2 decimals) | — | Shown |
| **Discount (%)** | No | User input (`0`–`50` whole number); defaults to `0%` when blank | — | Shown |
| **Final Cost** | System-set | Read-only calculated value per `R23` (USD, 2 decimals) | — | Shown |
| **Status** | System-set | Read-only (`Active`) | Status | Shown |
| **Created At** | System-set | Read-only system timestamp | — *(used for ordering)* | Shown |

### 3.2 Editability Matrix

| Field | `Active` (No Payments) | `Active` (≥ 1 Payment) | `Cancelled` | `Completed` |
|---|---|---|---|---|
| **Patient** | Immutable (`M32`) | Immutable (`M32`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Responsible Doctor** | Immutable (`M32`) | Immutable (`M32`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Created At** | Immutable (`M32`) | Immutable (`M32`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Treatment** | Editable (`R39`, `R40`) | Locked (`M33`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Discount (%)** | Editable (`R22`, `R39`) | Locked (`M33`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Full Cost** | System-Controlled Read-Only (`R21`, `R40`, `M28`) | System-Controlled Read-Only (`M28`, `M33`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Final Cost** | System-Controlled Read-Only (`R23`, `R40`) | System-Controlled Read-Only (`M33`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Description** | Editable (`R24`, `R38`) | Editable (`R24`, `R38`) | Read-Only (`M34`) | Read-Only (`M35`) |
| **Status** | System-Controlled (`R26`, `M29`) | System-Controlled (`R26`, `M29`) | Read-Only (`M34`) | Read-Only (`M30`, `M35`) |

---

## 4. View Specifications

### 4.1 List View

- **Scope:** Displays all Treatment Plans belonging to the current clinic (`R17`).
- **Displayed Fields:** Displays only **Patient Name**, **Responsible Doctor Name**, and **Status** for each plan, along with an action/button to open the plan's Details View.
- **Ordering:** Default ordering is by `Created At`, newest first.
- **Pagination:** **10 Treatment Plans per page**.
- **Controls:** No search controls, no filtering controls, and no sorting controls.
- **Empty State:** When the clinic has no Treatment Plans, the List View page opens normally and displays `M37`.

### 4.2 Details View

- **Core Fields:** Displays all nine core Treatment Plan fields listed in Section 3.1: `Patient`, `Responsible Doctor`, `Treatment`, `Description`, `Full Cost`, `Discount (%)`, `Final Cost`, `Status`, and `Created At`.
- **Blank Description:** When `Description` is blank, display placeholder message `M38`.
- **Related Sessions:** Displays the plan's related Sessions. This specification only establishes that related Sessions are displayed in the Details View; their specific fields, displayed information, and behavior will be defined in the future Session Specification.
- **Invalid Access:**
  - If the requested Treatment Plan does not exist, reject access and display `M39`.
  - If the requested Treatment Plan belongs to another clinic, reject access and display `M40`. Never expose another clinic's data.

---

## 5. Business Rules

### Shared Rules

- **R16 — Shared Clinic Account:** Each clinic has one shared account used by the Clinic Owner and doctors. Doctors are records within the clinic and do not have separate login accounts (`ADR-001`).
- **R17 — Clinic Data Isolation:** Every treatment plan belongs to one clinic. Each clinic can only view, create, and update its own treatment plans. Referenced `Patient`, `Responsible Doctor`, and `Treatment` records must exist and belong to the current clinic; non-existent or cross-clinic references must be rejected (`M23`).
- **R18 — One Main Treatment per Plan:** Each treatment plan represents exactly one main treatment selected from the clinic's predefined treatment list. Multiple treatments require separate treatment plans.
- **R19 — Multiple Active Plans Allowed:** A patient may have multiple `Active` treatment plans at the same time, including multiple plans for the same treatment.
- **R20 — Currency and Precision:** All monetary amounts are in USD and stored/displayed with two decimal places.
- **R21 — Full Cost Price Snapshot & Read-Only:** `Full Cost` is always system-controlled and read-only (`M28`). On creation, it is set as a snapshot of the selected treatment's predefined price. Future changes to the predefined treatment's price must not affect existing plans.
- **R22 — Discount Validation:** `Discount` is an optional whole-number percentage from `0` to `50` inclusive. Blank input defaults to `0`. Negative values (`M25`), values above `50` (`M26`), decimal values, and non-numeric values (`M27`) must be rejected.
- **R23 — Final Cost Calculation:** `Final Cost` is always system-controlled and read-only, calculated as:

  `Full Cost - (Full Cost × Discount / 100)`

  Calculate using full precision before rounding, then round to two decimal places using standard **Round Half Up**. Do not round the discount amount early.

  *Example:* `Full Cost = $10.10`, `Discount = 5%` → exact `$9.595` → `Final Cost = $9.60`.
- **R24 — Description Validation:** `Description` is optional, has no minimum length, and cannot exceed `1,000` characters (`M24`).
- **R25 — Form Data Preservation:** When creation or update validation fails, keep the form open and preserve all values entered by the user.
- **R26 — Status Lifecycle:** Allowed statuses are `Active`, `Completed`, and `Cancelled`. Users cannot manually set a plan to `Completed` (`M29`). The system automatically changes an `Active` plan to `Completed` only when all its sessions are completed and the full `Final Cost` has been paid (`ADR-002`).
- **R27 — Completed Plan Finality:** A `Completed` plan cannot be reopened or changed to another status (`M30`). Additional treatment requires a new treatment plan.

### Create Rules

- **R28 — Patient Selection:** A `Patient` must be selected. If the clinic has no patients, creation is blocked with `M17`. If patients exist but none is selected, creation is blocked with `M18`.
- **R29 — Responsible Doctor Selection:** A `Responsible Doctor` must be selected. If the clinic has no doctors, creation is blocked with `M19`. If doctors exist but none is selected, creation is blocked with `M20`.
- **R30 — Treatment Selection:** A predefined `Treatment` must be selected. If the clinic has no predefined treatments, creation is blocked with `M21`. If treatments exist but none is selected, creation is blocked with `M22`.
- **R31 — Initial Status & Timestamp:** Every newly created plan starts with `Status = Active` and a system-generated, immutable `Created At` timestamp.

### View Rules

- **R32 — List View Ordering & Pagination:** The List View displays only `Patient Name`, `Responsible Doctor Name`, `Status`, and a details action for each plan in the current clinic, ordered by `Created At` newest first, paginated at 10 plans per page, with no search, filtering, or sorting controls.
- **R33 — List Empty State:** If the current clinic has no treatment plans, the List View page opens normally and displays `M37`.
- **R34 — Details View Fields & Sessions:** Opening a valid plan belonging to the current clinic displays all nine core fields defined in Section 3.1 (Core Treatment Plan Fields) and the plan's related Sessions (whose specific fields, displayed information, and behavior will be defined in the future Session Specification). If `Description` is blank, display `M38`.
- **R35 — Invalid Access Protection:** Opening a non-existent plan is rejected with `M39`. Opening a plan belonging to another clinic is rejected with `M40` without exposing any data from that clinic.

### Update Rules

- **R36 — Always-Immutable Fields:** `Patient`, `Responsible Doctor`, and `Created At` can never be changed after creation, regardless of status or payment history (`M32`).
- **R37 — Non-Active Plans Read-Only:** `Cancelled` plans are completely read-only until reactivated (`M34`). `Completed` plans are permanently read-only (`M35`).
- **R38 — Description Editable on Active Plans:** On an `Active` plan, `Description` remains editable both before and after any payment is recorded.
- **R39 — Treatment & Discount Editable Only Before Payment:** On an `Active` plan, `Treatment` and `Discount` can be updated only before any payment exists. Once at least one payment has been recorded, `Treatment`, `Full Cost`, `Discount`, and `Final Cost` are locked (`M33`).
- **R40 — Cost Recalculation on Treatment Change:** When `Treatment` is changed on an `Active` plan with no recorded payments:
  - A valid treatment belonging to the current clinic must be selected (`M22`, `M23`).
  - `Full Cost` automatically updates to the newly selected treatment's current predefined price.
  - The existing `Discount` percentage is retained (unless simultaneously updated to another valid value per `R22`).
  - `Final Cost` is automatically recalculated per `R23`.

---

## 6. Exact Messages

All system messages are displayed in English and explain what happened and what the user needs to do next.

| ID | Trigger / Context | Exact Message |
|---|---|---|
| **M17** | Clinic has no registered patients (Create) | `No patients have been added to this clinic yet. Please add a patient before creating a treatment plan.` |
| **M18** | Patients exist, none selected (Create) | `Please select a patient for this treatment plan.` |
| **M19** | Clinic has no registered doctors (Create) | `No doctors have been added to this clinic yet. Please add a doctor before creating a treatment plan.` |
| **M20** | Doctors exist, none selected (Create) | `Please select a responsible doctor for this treatment plan.` |
| **M21** | Clinic has no predefined treatments (Create) | `No treatments have been added to this clinic yet. Please add a treatment before creating a treatment plan.` |
| **M22** | Treatments exist, none selected (Create / Update) | `Please select a treatment for this treatment plan.` |
| **M23** | Non-existent or cross-clinic Patient, Doctor, or Treatment referenced | `The selected record does not exist or does not belong to this clinic. Please refresh the page and select a valid record.` |
| **M24** | `Description` exceeds 1,000 characters | `Description cannot exceed 1,000 characters. Please shorten your text and try again.` |
| **M25** | `Discount` is negative (e.g., `-1`) | `Discount cannot be negative. Please enter a whole number between 0 and 50.` |
| **M26** | `Discount` is greater than 50 (e.g., `51`) | `Discount cannot exceed 50%. Please enter a whole number between 0 and 50.` |
| **M27** | `Discount` is decimal or non-numeric (e.g., `10.5`, `abc`) | `Discount must be a whole-number percentage between 0 and 50. Decimal and non-numeric values are not allowed.` |
| **M28** | User attempts to manually override `Full Cost` | `Full Cost is read-only and is set automatically from the selected treatment's price. To reduce the cost, use the Discount field.` |
| **M29** | User attempts to manually set status to `Completed` | `Treatment plan status cannot be set to Completed manually. It changes to Completed automatically when all sessions are completed and the full Final Cost is paid.` |
| **M30** | User attempts to change/reopen a `Completed` plan's status | `This treatment plan is Completed and its status cannot be changed. Please create a new treatment plan for additional treatment.` |
| **M31** | Treatment plan created successfully | `Treatment plan created successfully.` |
| **M32** | User attempts to change `Patient`, `Responsible Doctor`, or `Created At` | `Patient, Responsible Doctor, and Created At cannot be changed after a treatment plan is created.` |
| **M33** | User attempts to change `Treatment` or `Discount` after a payment exists | `Treatment and Discount cannot be changed because a payment has already been recorded for this treatment plan.` |
| **M34** | User attempts to edit a `Cancelled` plan | `This treatment plan is Cancelled and cannot be edited. Please reactivate it to Active before making changes.` |
| **M35** | User attempts to edit a `Completed` plan | `This treatment plan is Completed and cannot be edited.` |
| **M36** | Treatment plan updated successfully | `Treatment plan updated successfully.` |
| **M37** | Clinic has no treatment plans (List View empty state) | `No treatment plans have been added to this clinic yet.` |
| **M38** | `Description` is blank (Details View placeholder) | `No description has been added yet.` |
| **M39** | Requested treatment plan does not exist (Details View) | `The requested treatment plan could not be found.` |
| **M40** | Requested treatment plan belongs to another clinic (Details View) | `You do not have permission to access this treatment plan.` |

---

## 7. Acceptance Criteria

Each criterion is testable and evaluated as **PASS** or **FAIL**.

### Create Treatment Plan

#### AC21 — Create Treatment Plan with Default Blank Fields
- **Given** a clinic has patient `"Sara Ali"`, doctor `"Dr. Omar"`, and predefined treatment `"Dental Filling"` priced at `$120.00`
- **When** a user creates a treatment plan selecting `"Sara Ali"`, `"Dr. Omar"`, and `"Dental Filling"`, leaving `Description` and `Discount` blank
- **Then** the plan is saved with `Full Cost = $120.00`, `Discount = 0%`, `Final Cost = $120.00`, `Status = Active`, a system-set `Created At` timestamp, and `M31` is displayed.

#### AC22 — Final Cost Rounding (Round Half Up Without Early Discount Rounding)
- **Given** a clinic has predefined treatment `"Consultation Package"` priced at `$10.10`, a valid patient, and a valid doctor
- **When** a user creates a treatment plan with that treatment and `Discount = 5`
- **Then** the exact discount is `$0.505` (not rounded before subtraction), `Full Cost` is `$10.10`, `Final Cost` is rounded using standard Round Half Up to `$9.60`, and `M31` is displayed.

#### AC23 — Boundary Discount Values Accepted
- **Given** a clinic has predefined treatment `"Root Canal"` priced at `$200.00`, a valid patient, and a valid doctor
- **When** a user creates one plan with `Discount = 0` and another plan with `Discount = 50`
- **Then** both plans are saved: the first with `Final Cost = $200.00` and the second with `Final Cost = $100.00`.

#### AC24 — Reject Invalid Discounts and Preserve Form Data
- **Given** a user is creating a treatment plan with valid Patient, Responsible Doctor, Treatment, and Description `"Upper left tooth"` entered
- **When** the user submits a `Discount` of `-1`, `51`, `10.5`, or `abc` (tested separately)
- **Then** creation is rejected with `M25` (`-1`), `M26` (`51`), or `M27` (`10.5` or `abc`), the form stays open, and all previously entered values remain preserved.

#### AC25 — Empty Clinic Lists & Missing Selection Errors
- **Given** a clinic has (a) no registered patients, (b) registered patients with none selected, (c) no registered doctors, (d) registered doctors with none selected, (e) no predefined treatments, or (f) predefined treatments with none selected
- **When** a user attempts to create a treatment plan
- **Then** creation is blocked with the matching message (`M17` for a, `M18` for b, `M19` for c, `M20` for d, `M21` for e, `M22` for f), the form stays open, and any other entered values remain preserved.

#### AC26 — Clinic Data Isolation on Create
- **Given** a user in Clinic A submits a new treatment plan referencing a Patient, Doctor, or Treatment that belongs to Clinic B or does not exist
- **When** the system validates the request
- **Then** creation is rejected, no plan is created, and `M23` is displayed.

#### AC27 — Multiple Active Plans for Same Patient and Same Treatment
- **Given** patient `"Sara Ali"` already has an `Active` treatment plan for `"Dental Filling"`
- **When** a user creates a second treatment plan for `"Sara Ali"` with `"Dental Filling"` and Description `"Tooth #14"`
- **Then** the second plan is saved with `Status = Active`, both plans remain `Active` independently, and `M31` is displayed.

#### AC28 — Price Snapshot Preserved & Manual Full Cost Override Rejected
- **Given** a treatment plan was created for `"Crown"` when its predefined price was `$300.00` (`Discount = 10%`, `Final Cost = $270.00`)
- **When** the clinic updates `"Crown"` in its predefined list to `$350.00`
- **Then** the existing plan retains `Full Cost = $300.00` and `Final Cost = $270.00`, and a new plan for `"Crown"` uses `Full Cost = $350.00`;
- **And when** a user attempts to manually override `Full Cost` during creation (e.g., submitting `$250.00`), the override is rejected with `M28`.

#### AC29 — Description Maximum Length Validation on Create
- **Given** a user is creating a treatment plan with valid Patient, Doctor, and Treatment
- **When** the user enters a `Description` of `1,001` characters and submits
- **Then** creation is rejected with `M24`, the form stays open, and the entered text remains preserved.

---

### View Treatment Plans

#### AC30 — List View Displays Clinic Plans Ordered Newest First with Pagination
- **Given** Clinic A has 12 treatment plans and Clinic B has 3 treatment plans
- **When** a user in Clinic A opens the Treatment Plans List View
- **Then** only Clinic A's plans are shown, ordered by `Created At` newest first, with 10 plans on page 1 and 2 plans on page 2;
- **And** each row displays only `Patient Name`, `Responsible Doctor Name`, `Status`, and a details action/button, with no search, filtering, or sorting controls.

#### AC31 — List View Empty State
- **Given** a clinic has zero treatment plans
- **When** a user opens the Treatment Plans List View
- **Then** the page opens normally without errors and displays `M37`.

#### AC32 — Details View Displays All Nine Core Fields, Blank Description Placeholder, and Related Sessions
- **Given** a treatment plan exists in the current clinic with a blank `Description`
- **When** a user clicks the details action to open the plan
- **Then** all nine core fields from Section 3.1 (`Patient`, `Responsible Doctor`, `Treatment`, `Description`, `Full Cost`, `Discount (%)`, `Final Cost`, `Status`, `Created At`) are displayed, `M38` is shown for the blank `Description`, and the related Sessions section/display is included *(with specific Session fields, displayed information, and behavior deferred to the future Session Specification)*.

#### AC33 — Details View Rejects Non-Existent and Cross-Clinic Access
- **Given** a user in Clinic A requests the Details View for (a) a non-existent treatment plan ID, or (b) a treatment plan belonging to Clinic B
- **When** the system processes the request
- **Then** access is rejected with `M39` for (a) and `M40` for (b), and no data from Clinic B is exposed.

---

### Update Treatment Plan

#### AC34 — Change Treatment Before Payment Recalculates Costs
- **Given** an `Active` treatment plan has no recorded payments, `Treatment = "Dental Filling"` (`Full Cost = $100.00`), `Discount = 20%`, and `Final Cost = $80.00`
- **When** a user changes `Treatment` to `"Root Canal"` (current predefined price `$250.00`) and saves
- **Then** the plan updates to `Full Cost = $250.00`, preserves `Discount = 20%`, recalculates `Final Cost = $200.00`, and displays `M36`.

#### AC35 — Update Discount Before Payment and Validate Boundaries
- **Given** an `Active` treatment plan has no recorded payments and `Full Cost = $10.10`
- **When** a user updates `Discount` to `5` and saves
- **Then** `Final Cost` recalculates to `$9.60` (standard Round Half Up without early discount rounding) and `M36` is displayed;
- **And when** the user submits `-1`, `51`, `10.5`, or `abc`, the update is rejected with `M25`, `M26`, or `M27` respectively, the edit form stays open, and entered values remain preserved.

#### AC36 — Lock Treatment & Discount After Payment While Allowing Description Edit
- **Given** an `Active` treatment plan has at least one recorded payment
- **When** a user attempts to change `Treatment` or `Discount`
- **Then** the update is rejected with `M33` and existing pricing remains unchanged;
- **And when** the user updates only `Description` to `"Follow-up notes"` (≤ 1,000 characters), the update succeeds and `M36` is displayed.

#### AC37 — Reject Editing Always-Immutable Fields
- **Given** an `Active` treatment plan exists (with or without recorded payments)
- **When** a user attempts to change `Patient`, `Responsible Doctor`, or `Created At`
- **Then** the update is rejected with `M32` and the original values remain unchanged.

#### AC38 — Reject Editing Cancelled or Completed Plans
- **Given** treatment plans exist in `Cancelled` and `Completed` statuses
- **When** a user attempts to edit any field on each plan
- **Then** the update is rejected with `M34` (`Cancelled`) or `M35` (`Completed`), and each plan remains unchanged.

#### AC39 — Reject Invalid Description, Missing/Cross-Clinic Treatment, Manual Full Cost, or Manual Completion on Update
- **Given** an `Active` treatment plan exists with no recorded payments
- **When** a user submits (a) an empty treatment selection, (b) a treatment from another clinic or one that no longer exists, (c) a `Description` of `1,001` characters, (d) a manual `Full Cost` override, or (e) a manual status change to `Completed`
- **Then** the update is rejected with `M22` (a), `M23` (b), `M24` (c), `M28` (d), or `M29` (e), the edit form stays open, and entered values remain preserved.

---

## 8. Out of Scope

- **Cancelling Treatment Plans** (covered in a separate specification).
- **Reactivating Treatment Plans** (covered in a separate specification).
- **Deleting Treatment Plans**, including soft delete (covered in a separate specification).
- **Session Management** (Session-specific fields, rules, and behavior) and **Payment Recording / Balance Tracking** (covered in separate future specifications).
- **Search, filtering, and sorting** on the Treatment Plans List View.
- **Predefined treatment price validation** (handled in Treatment Management).
- **Product-level exclusions** documented in [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md) (appointment booking, WhatsApp reminders, patient attachments, dental chart, separate doctor login accounts, patient history page).

---

## 9. Related References

- `Decisions: ADR-001, ADR-002`
- [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md) — Feature 002 overview and shared project context
- [PRODUCT.md](file:///C:/dental-clinic-brain/docs/PRODUCT.md) — Product goals, account model, and glossary
- [ADR-001-clinic-account-model.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-001-clinic-account-model.md)
- [ADR-002-treatment-plan-structure.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-002-treatment-plan-structure.md)
