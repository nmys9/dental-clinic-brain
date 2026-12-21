# Feature Specification 005: Predefined Treatment Management

**Status**: approved · **Owner**: Noor · **Decisions:** `ADR-001`, `ADR-002`

**Related Architecture:** [ARCHITECTURE.md](file:///C:/dental-clinic-brain/docs/ARCHITECTURE.md) (`ClinicContext` multi-tenancy boundary)

## 1. North Star / Goal

Enable users sharing the clinic account to define and maintain the clinic's predefined treatments and their USD prices so that these treatments can be selected when creating Treatment Plans.

---

## 2. Scope & Users

- **Users & Permissions:** Every clinic uses one shared account (`ADR-001`, Spec 002 `R16`). All users accessing the clinic's shared account have equal permissions; there are no separate Admin, Owner, or Doctor login accounts or role-based permissions.
- **Multi-Tenancy:** Every predefined treatment belongs to one clinic and is accessed through the abstract `ClinicContext` boundary without an authentication dependency. Cross-clinic access and references are rejected.
- **User Interface:** Web application only, responsive on desktop and mobile, English interface and English user-facing messages only, supporting Light Mode and Dark Mode.
- **Supported Operations:** Create a predefined treatment, view the clinic's predefined treatments, view predefined treatment details, and update an existing predefined treatment.

---

## 3. User Stories

- **US21 (Create Predefined Treatment):** As a clinic user, I want to add a predefined treatment with a name, description, and USD price through the clinic's shared account, so that it can be selected when creating treatment plans.
- **US22 (View Predefined Treatments List):** As a clinic user, I want to view all predefined treatments offered by my clinic, so that I can see available treatments and their current prices.
- **US23 (View Predefined Treatment Details):** As a clinic user, I want to open a predefined treatment's details view, so that I can review its full description and price.
- **US24 (Update Predefined Treatment):** As a clinic user, I want to update a predefined treatment's name, description, or price without altering existing treatment plans' stored price snapshots, so that the clinic's price list stays current while historical agreements remain intact.

---

## 4. Data Fields

| Field | Required | Editable on Update | Notes |
|---|---|---|---|
| **Name** | Yes | Yes | Must be unique within the same clinic (`R61`). |
| **Description** | Yes | Yes | Maximum `1,000` characters; no additional minimum length (`R62`). |
| **Price** | Yes | Yes | USD, strictly greater than `0`, up to two decimal places, no arbitrary upper limit (`R63`). |

---

## 5. Business Rules

### Shared Rules Referenced

The following rules are defined in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md) and apply here without redefinition:

- **R16 — Shared Clinic Account:** Clinic Owner and doctors share one clinic account (`ADR-001`).
- **R20 — Currency and Precision:** All monetary amounts are in USD and stored/displayed with two decimal places.
- **R21 — Full Cost Price Snapshot:** Changes to a predefined treatment's price must not affect existing Treatment Plans; existing plans preserve their stored `Full Cost` snapshot.
- **R25 — Form Data Preservation:** When creation or update validation fails, keep the form open and preserve all values entered by the user.

### Predefined Treatment Management Rules

- **R59 — Clinic Data Isolation:** Every predefined treatment belongs to one clinic. Each clinic can only view, create, and update its own predefined treatments via `ClinicContext`. Non-existent treatment access is rejected with `M67`, and cross-clinic access is rejected with `M68` without exposing another clinic's data.
- **R60 — Required Treatment Fields:** `Name` (`M59`), `Description` (`M61`), and `Price` (`M63`) are all required on creation and update. Blank or whitespace-only values for `Name` or `Description`, or missing `Price`, must be rejected.
- **R61 — Treatment Name Normalization & Uniqueness Within Clinic:** Before uniqueness comparison, `Name` is normalized by trimming leading and trailing whitespace, collapsing consecutive internal spaces into a single space, and comparing English letters case-insensitively. Two predefined treatments in the same clinic must not have the same normalized `Name` (`M60`). Another clinic may have a predefined treatment with the same `Name`. This rule applies on both creation and update (excluding the treatment being updated).
- **R62 — Description Validation:** `Description` is required, must not exceed `1,000` characters (`M62`), and has no additional minimum length.
- **R63 — Price Validation & Precision:** `Price` is required, numeric, in USD (`R20`), and strictly greater than `0` with no arbitrary maximum price. Whole numbers (e.g., `10` → `10.00`), one decimal place (e.g., `10.5` → `10.50`), and two decimal places (e.g., `10.25`) are accepted and stored/displayed with two decimal places (`R20`). Zero or negative values (`M64`), values with more than two decimal places (e.g., `10.125`, without automatic rounding), and non-numeric values (`M69`) must be rejected.
- **R64 — View Predefined Treatments, Ordering, Pagination & Empty State:** Users sharing the clinic account can view all predefined treatments belonging to their clinic sorted alphabetically by `Name` (A–Z), paginated at **10 treatments per page** when more than 10 treatments exist, and open any treatment's details (`Name`, `Description`, `Price`). If the clinic has no predefined treatments, the list view opens normally and displays `M66`.
- **R65 — Update Predefined Treatment & Snapshot Preservation:** Users sharing the clinic account can update `Name`, `Description`, and `Price` on an existing predefined treatment belonging to the current clinic (`M65`), subject to `R60`–`R63`. Updating `Price` affects only Treatment Plans created after the price change; existing Treatment Plans preserve their previously stored `Full Cost` snapshot (`R21`) without recalculation.
- **R66 — No Deletion or Activation/Deactivation:** Predefined treatments cannot be deleted, activated, or deactivated in this version.
- **R67 — Integration with Treatment Plan Management:** Predefined treatments are available for selection when creating or updating Treatment Plans in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md). Empty predefined treatment list handling during Treatment Plan creation is defined in Spec 002 (`R30`, `M21`).

---

## 6. Exact Messages

All system messages are displayed in English.

| ID | Trigger / Context | Exact Message |
|---|---|---|
| **M58** | Predefined treatment created successfully | `Predefined treatment created successfully.` |
| **M59** | Treatment `Name` is missing or blank | `Treatment name is required.` |
| **M60** | Duplicate treatment `Name` in the same clinic | `A treatment with this name already exists in this clinic.` |
| **M61** | Treatment `Description` is missing or blank | `Treatment description is required.` |
| **M62** | Treatment `Description` exceeds `1,000` characters | `Treatment description cannot exceed 1,000 characters. Please shorten your text and try again.` |
| **M63** | Treatment `Price` is missing | `Treatment price is required.` |
| **M64** | Treatment `Price` is zero or negative | `Treatment price must be greater than 0.00 USD.` |
| **M65** | Predefined treatment updated successfully | `Predefined treatment updated successfully.` |
| **M66** | Clinic has no predefined treatments (List View empty state) | `No predefined treatments have been added to this clinic yet.` |
| **M67** | Requested predefined treatment does not exist | `The requested predefined treatment could not be found.` |
| **M68** | Requested predefined treatment belongs to another clinic | `You do not have permission to access this predefined treatment.` |
| **M69** | Treatment `Price` is non-numeric or has more than two decimal places | `Treatment price must be a valid number greater than 0.00 USD with up to two decimal places.` |

---

## 7. Acceptance Criteria

Each criterion is testable and evaluated as **PASS** or **FAIL**.

#### AC62 — Create Predefined Treatment with Valid Required Fields
- **Given** a clinic has no predefined treatment named `"Dental Filling"`
- **When** a clinic user creates a predefined treatment with `Name = "Dental Filling"`, `Description = "Composite tooth filling"`, and `Price = 120.00`
- **Then** the treatment is saved within the current clinic with `Price = $120.00`, and `M58` is displayed.

#### AC63 — Reject Missing Required Fields and Preserve Form Data
- **Given** a clinic user is creating or updating a predefined treatment
- **When** the user submits (a) blank `Name`, (b) blank `Description`, or (c) missing `Price` (tested separately)
- **Then** the action is rejected with `M59` (a), `M61` (b), or `M63` (c), the form stays open, and all other entered values remain preserved.

#### AC64 — Enforce Treatment Name Uniqueness Within Clinic
- **Given** Clinic A already has a predefined treatment named `"Root Canal"`, and Clinic B has no treatment named `"Root Canal"`
- **When** Clinic A attempts to create another treatment with `Name = "Root Canal"`
- **Then** creation is rejected with `M60`;
- **And when** Clinic B creates a treatment with `Name = "Root Canal"`, creation succeeds with `M58`.

#### AC65 — Enforce Description Maximum Length (1,000 Characters)
- **Given** a clinic user is creating or updating a predefined treatment with valid `Name` and `Price`
- **When** the user submits a `Description` of `1,001` characters
- **Then** the action is rejected with `M62`, the form stays open, and the entered text remains preserved;
- **And when** the user submits a `Description` of `1,000` characters (or `1` character), the action succeeds.

#### AC66 — Enforce Positive Two-Decimal USD Price Boundaries
- **Given** a clinic user is creating or updating a predefined treatment with valid `Name` and `Description`
- **When** the user submits `Price` of `0`, `0.00`, or `-5` (tested separately)
- **Then** the action is rejected with `M64` and the form stays open with entered values preserved;
- **And when** the user submits `Price = 0.01`, `10` (stored/displayed as `$10.00`), `10.5` (stored/displayed as `$10.50`), or `10.25`, the action succeeds.

#### AC67 — View Clinic Predefined Treatments List, Empty State & A–Z Ordering
- **Given** Clinic A has 0 predefined treatments
- **When** a user in Clinic A opens the Predefined Treatments List View
- **Then** the page opens normally and displays `M66`;
- **And given** Clinic A has `"Root Canal"` and `"Crown"` and Clinic B has `"Filling"`, when Clinic A opens the List View, only Clinic A's treatments are displayed, sorted alphabetically by `Name` (`"Crown"`, then `"Root Canal"`).

#### AC68 — View Predefined Treatment Details
- **Given** Clinic A has predefined treatment `"Crown"` (`Description = "Porcelain crown"`, `Price = $300.00`)
- **When** a user in Clinic A opens `"Crown"`'s Details View
- **Then** `Name`, `Description`, and `Price` (`$300.00`) are displayed.

#### AC69 — Reject Non-Existent and Cross-Clinic Treatment Access
- **Given** a user in Clinic A requests Details View or Update for (a) a non-existent treatment ID, or (b) a treatment belonging to Clinic B
- **When** the system processes the request
- **Then** the request is rejected with `M67` for (a) and `M68` for (b), and no data from Clinic B is exposed.

#### AC70 — Update Predefined Treatment & Enforce Name Uniqueness on Update
- **Given** Clinic A has predefined treatments `"Crown"` and `"Dental Filling"`
- **When** a user updates `"Crown"`'s `Description` and `Price` to `$350.00` while keeping `Name = "Crown"`
- **Then** the update succeeds with `M65`;
- **And when** a user attempts to update `"Crown"`'s `Name` to `"Dental Filling"`, the update is rejected with `M60` and `"Crown"` remains unchanged.

#### AC71 — Price Update Preserves Existing Treatment Plan Snapshots
- **Given** Clinic A has an existing Treatment Plan for `"Crown"` created when its price was `$300.00` (`Full Cost = $300.00`)
- **When** a user updates `"Crown"`'s `Price` to `$350.00` and then creates a new Treatment Plan for `"Crown"`
- **Then** the existing Treatment Plan retains `Full Cost = $300.00` without recalculation, and the newly created Treatment Plan uses `Full Cost = $350.00`.

#### AC72 — Predefined Treatment Deletion and Activation/Deactivation Unavailable
- **Given** a predefined treatment exists in Clinic A
- **When** reviewing available predefined treatment operations
- **Then** no delete, activate, or deactivate operation is provided for predefined treatments (`R66`).

#### AC75 — Treatment Name Normalization & Case-Insensitive Uniqueness Edge Cases
- **Given** Clinic A has a predefined treatment named `"Root Canal"`
- **When** a user attempts to create a treatment with `Name = " root canal "` (leading/trailing spaces and lowercase) or `Name = "Root  Canal"` (consecutive internal spaces)
- **Then** creation is rejected with `M60` and entered form data is preserved;
- **And when** a user updates `"Root Canal"`'s `Price` while keeping `Name = "Root Canal"`, the update succeeds with `M65`.

#### AC76 — Reject Non-Numeric Price or More Than Two Decimal Places
- **Given** a clinic user is creating or updating a predefined treatment with valid `Name` and `Description`
- **When** the user submits `Price = 10.125` (more than two decimal places) or `Price = "abc"` (non-numeric) (tested separately)
- **Then** the action is rejected without automatic rounding with `M69`, the form stays open, and entered values remain preserved.

#### AC77 — Predefined Treatments Pagination Boundaries (1, 10, and 11 Records)
- **Given** Clinic A has (a) 1 treatment, (b) 10 treatments, or (c) 11 treatments (tested separately)
- **When** a user in Clinic A opens the Predefined Treatments List View
- **Then** in (a) and (b) all treatments appear on a single page sorted alphabetically by `Name` (A–Z), and in (c) page 1 displays the first 10 treatments (A–Z) and page 2 displays the 11th treatment.

---

## 8. Out of Scope

- Deleting predefined treatments.
- Activating or deactivating predefined treatments.
- Treatment categories or additional fields not supported by documented requirements.
- Treatment Plan creation or editing workflows (covered in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md)).

---

## 9. Related References

- `Decisions: ADR-001, ADR-002`
- [CLAUDE.md](file:///C:/dental-clinic-brain/CLAUDE.md)
- [PRODUCT.md](file:///C:/dental-clinic-brain/docs/PRODUCT.md)
- [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md)
- [ARCHITECTURE.md](file:///C:/dental-clinic-brain/docs/ARCHITECTURE.md)
- [ADR-001-clinic-account-model.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-001-clinic-account-model.md)
- [ADR-002-treatment-plan-structure.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-002-treatment-plan-structure.md)
- [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md)
