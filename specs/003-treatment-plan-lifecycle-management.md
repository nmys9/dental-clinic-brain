# Feature Specification 003: Treatment Plan Lifecycle Management

**Status**: approved · **Owner**: Noor · **Decisions:** `ADR-001`, `ADR-002`

**Dependencies:** Operates on treatment plans managed under [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md).

## 1. North Star / Goal

Enable the Clinic Owner and doctors to cancel an `Active` treatment plan with a mandatory, append-only reason and timestamp—preserving the treatment plan, its related Sessions, payment records, and prior cancellation history—and to reactivate a `Cancelled` treatment plan back to `Active` while enforcing valid status transitions.

---

## 2. User Stories

- **US13 (Cancel with Reason):** As a Clinic Owner or doctor, I want to cancel an `Active` treatment plan with a mandatory reason, so that the clinic documents why the treatment was stopped or paused.
- **US14 (Preserve Records on Cancellation):** As a Clinic Owner or doctor, I want to cancel an `Active` plan even after payments have been recorded while keeping the plan, its related Sessions, and its payment records intact, so that real-world cancellations are tracked without losing clinical or financial history.
- **US15 (Append-Only Cancellation History):** As a Clinic Owner or doctor, I want each cancellation reason and timestamp stored permanently as read-only history—including when a plan is reactivated and cancelled again—so that previous reasons are never modified or overwritten.
- **US16 (Reactivate to Active):** As a Clinic Owner or doctor, I want to reactivate a `Cancelled` treatment plan back to `Active` while preserving all previous cancellation history and blocking invalid transitions, so that paused treatments can safely resume.

---

## 3. Status Transition Matrix

| Current Status | Cancel | Reactivate | Direct `Cancelled → Completed` |
|---|---|---|---|
| **`Active`** | Allowed → `Cancelled` (requires reason; `M44`) | Rejected (`M45`) | N/A |
| **`Cancelled`** | Rejected (`M41`) | Allowed → `Active` (`M47`) | Rejected (`M46`) |
| **`Completed`** | Rejected (`M30`) | Rejected (`M30`) | N/A |

---

## 4. Business Rules

### Shared Rules

The following rules are defined in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md) and apply to all lifecycle actions without redefinition:

- **R16 — Shared Clinic Account:** Clinic Owner and doctors use the clinic's shared account (`ADR-001`).
- **R17 — Clinic Data Isolation:** Only treatment plans belonging to the current clinic can be cancelled or reactivated.
- **R25 — Form Data Preservation:** If validation fails (such as an invalid cancellation reason), keep the form open and preserve the input entered by the user.
- **R26 — Status Lifecycle & Automatic Completion:** Allowed statuses are `Active`, `Completed`, and `Cancelled`. Users cannot manually set a plan's status to `Completed` (`M29`). The system automatically transitions an `Active` plan to `Completed` only when all existing automatic completion conditions in `R26` (`ADR-002`) are satisfied.
- **R27 — Completed Plan Finality:** A `Completed` plan cannot be reopened or changed to another status (`M30`).
- **R35 — Invalid Access Protection:** Attempting to cancel or reactivate a non-existent plan is rejected with `M39`; attempting to access a plan belonging to another clinic is rejected with `M40` without exposing any data from that clinic.

### Cancel Rules

- **R41 — Cancellation Eligibility:** Only an `Active` treatment plan can be cancelled, including when payments have already been recorded.
  - A `Completed` plan cannot be cancelled (`M30`).
  - An already `Cancelled` plan cannot be cancelled again (`M41`).
- **R42 — Required Cancellation Reason:** Cancelling a plan requires a cancellation reason entered as text:
  - Empty or whitespace-only input (e.g., `""`, `"   "`) must be rejected (`M42`).
  - Input exceeding `500` characters must be rejected (`M43`).
- **R43 — Cancellation Status & Timestamp:** When a valid cancellation is submitted, the system sets `Status = Cancelled` and stores the cancellation reason together with the current system timestamp (`M44`).
- **R44 — Record Preservation During Cancellation:** Cancelling a treatment plan preserves the treatment plan, its related Sessions, its payment records, and all previous cancellation history intact and unmodified.
- **R45 — Append-Only & Immutable Cancellation History:**
  - Each cancellation creates a new history entry containing the cancellation reason and system timestamp.
  - Previous entries cannot be modified or overwritten.
  - A later cancellation after reactivation creates a new history entry.

### Reactivate Rules

- **R46 — Reactivation Eligibility:** Only a `Cancelled` treatment plan can be reactivated back to `Active` (`M47`). Reactivation changes the status from `Cancelled` to `Active` and never manually sets the plan to `Completed`.
  - A `Completed` plan cannot be reactivated (`M30`).
  - An already `Active` plan cannot be reactivated (`M45`).
- **R47 — No Direct `Cancelled → Completed` Transition:** Any attempt to perform a direct `Cancelled → Completed` transition is rejected with `M46`. Consistent with `R26`, users cannot manually set a plan's status to `Completed`; a `Cancelled` plan must first be reactivated to `Active`. If the existing automatic completion conditions (`R26`) are already satisfied after reactivation, the existing system rule applies.
- **R48 — Preserve Cancellation History on Reactivation:** Reactivating a `Cancelled` plan preserves all previous cancellation history entries (reasons and timestamps) intact and unmodified.
- **R49 — Post-Reactivation Behavior:** Once reactivated to `Active`, the plan is governed by the `Active` editing rules in [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md) and may be cancelled again per `R41`–`R45`.

---

## 5. Exact Messages

### Shared Messages (from Spec 002)

- **M30** *(Attempt to cancel or reactivate a `Completed` plan)*: `This treatment plan is Completed and its status cannot be changed. Please create a new treatment plan for additional treatment.`
- **M39** *(Requested treatment plan does not exist)*: `The requested treatment plan could not be found.`
- **M40** *(Requested treatment plan belongs to another clinic)*: `You do not have permission to access this treatment plan.`

### Lifecycle-Specific Messages

| ID | Trigger / Context | Exact Message |
|---|---|---|
| **M41** | User attempts to cancel a plan that is already `Cancelled` | `This treatment plan is already Cancelled and cannot be cancelled again.` |
| **M42** | Cancellation reason is empty or whitespace-only | `A cancellation reason is required. Please enter the reason for cancelling this treatment plan.` |
| **M43** | Cancellation reason exceeds `500` characters | `Cancellation reason cannot exceed 500 characters. Please shorten your text and try again.` |
| **M44** | Treatment plan cancelled successfully | `Treatment plan cancelled. All existing sessions, payments, and cancellation history have been preserved.` |
| **M45** | User attempts to reactivate a plan that is already `Active` | `This treatment plan is already Active and does not need to be reactivated.` |
| **M46** | Attempt to perform a direct `Cancelled → Completed` transition | `A cancelled treatment plan cannot be changed directly to Completed. Please reactivate it to Active first.` |
| **M47** | Treatment plan reactivated successfully | `Treatment plan reactivated successfully. Previous cancellation history has been preserved.` |

---

## 6. Acceptance Criteria

Each criterion is testable and evaluated as **PASS** or **FAIL**.

### Cancel Treatment Plan

#### AC40 — Cancel Active Plan Without Payments
- **Given** an `Active` treatment plan exists with no sessions or payments
- **When** a user cancels the plan with reason `"Patient travelling"`
- **Then** `Status` changes to `Cancelled`, a cancellation history entry containing `"Patient travelling"` and a system timestamp is recorded, and `M44` is displayed.

#### AC41 — Cancel Active Plan With Existing Sessions and Payments
- **Given** an `Active` treatment plan has existing Sessions and recorded payments
- **When** a user cancels the plan with reason `"Patient postponed treatment"`
- **Then** `Status` changes to `Cancelled`, the treatment plan, all existing Sessions, and all payment records remain intact and unmodified, a new cancellation history entry with the reason and timestamp is recorded, and `M44` is displayed.

#### AC42 — Reject Empty or Whitespace-Only Cancellation Reason
- **Given** a user is cancelling an `Active` treatment plan
- **When** the user submits `""` or `"   "` as the cancellation reason
- **Then** cancellation is rejected with `M42`, the plan remains `Active`, and the cancellation form stays open with the entered input preserved.

#### AC43 — Enforce 500-Character Maximum Cancellation Reason Length
- **Given** a user is cancelling an `Active` treatment plan
- **When** the user submits a `501`-character reason
- **Then** cancellation is rejected with `M43`, the plan remains `Active`, and the form stays open with the entered text preserved;
- **And when** the user submits a `500`-character reason, cancellation succeeds with `M44`.

#### AC44 — Append-Only & Immutable History Across Multiple Cancellations
- **Given** a plan was cancelled with `"Patient travelling"`, then reactivated to `Active`
- **When** a user cancels the plan again with `"Schedule conflict"`
- **Then** `Status` changes to `Cancelled`, cancellation history contains both entries (each with its own reason and timestamp) without modifying or overwriting the first entry, and previous entries remain read-only.

#### AC45 — Reject Cancelling Completed or Already Cancelled Plans
- **Given** treatment plans exist in `Completed` and `Cancelled` statuses
- **When** a user attempts to cancel each plan
- **Then** cancellation is rejected with `M30` (`Completed`) or `M41` (`Cancelled`), and each plan remains unchanged.

---

### Reactivate Treatment Plan

#### AC46 — Reactivate a Cancelled Plan to Active
- **Given** a treatment plan has `Status = Cancelled`
- **When** a user reactivates the plan
- **Then** `Status` changes to `Active` and `M47` is displayed.

#### AC47 — Cancellation History Preserved on Reactivation
- **Given** a `Cancelled` treatment plan has a recorded cancellation reason `"Patient travelling"` and timestamp
- **When** a user reactivates the plan to `Active`
- **Then** the previous cancellation reason and timestamp remain stored, visible, and unmodified.

#### AC48 — Reject Direct `Cancelled → Completed` Transition
- **Given** a treatment plan has `Status = Cancelled`
- **When** an attempt is made to transition the plan directly from `Cancelled` to `Completed`
- **Then** the transition is rejected with `M46` and the plan remains `Cancelled`.

#### AC49 — Reject Reactivating Completed or Already Active Plans
- **Given** treatment plans exist in `Completed` and `Active` statuses
- **When** a user attempts to reactivate each plan
- **Then** the action is rejected with `M30` (`Completed`) or `M45` (`Active`), and each plan remains unchanged.

#### AC50 — Post-Reactivation Applies Active Editing Rules
- **Given** a `Cancelled` plan with existing recorded payments is reactivated to `Active`
- **When** a user updates `Description` (≤ 1,000 characters), the update succeeds (`M36` per Spec 002);
- **And when** the user attempts to change `Treatment` or `Discount`, the update is rejected (`M33` per Spec 002).

---

### Clinic Data Isolation

#### AC51 — Reject Non-Existent and Cross-Clinic Lifecycle Actions
- **Given** a user in Clinic A attempts to cancel or reactivate (a) a non-existent treatment plan ID, or (b) a treatment plan belonging to Clinic B
- **When** the system processes the request
- **Then** the action is rejected with `M39` for (a) and `M40` for (b), and no data from Clinic B is exposed.

---

## 7. Out of Scope

- Creating, viewing, and updating treatment plans — see [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md).
- Deleting treatment plans (not part of this version).
- Detailed Session completion and Payment Recording behavior, including refunds or balance adjustments after cancellation (covered in future Session Management and Payment Recording specifications).
- Product-level exclusions documented in [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md).

---

## 8. Related References

- `Decisions: ADR-001, ADR-002`
- [002-treatment-plan-management.md](file:///C:/dental-clinic-brain/specs/002-treatment-plan-management.md)
- [FEATURES.md](file:///C:/dental-clinic-brain/docs/FEATURES.md) — Section 4.8 (Treatment Plan Status)
- [PRODUCT.md](file:///C:/dental-clinic-brain/docs/PRODUCT.md) — Product goals, account model, and glossary
- [ADR-001-clinic-account-model.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-001-clinic-account-model.md)
- [ADR-002-treatment-plan-structure.md](file:///C:/dental-clinic-brain/docs/decisions/ADR-002-treatment-plan-structure.md)
