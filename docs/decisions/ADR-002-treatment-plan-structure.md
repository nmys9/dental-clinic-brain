# ADR-002: Treatment Plan Structure

## Date
2026-12-17

## Status
Accepted

## Decided by
Tala (Project Team)

## Context
Dental treatments may require one or more visits. Recording each visit as a separate treatment makes it harder to follow the patient's complete treatment history, track treatment progress, and understand the total cost and remaining balance.

The system needs to organize related treatment sessions, costs, and payments under one treatment plan.

## Decision

### Treatment Plan
- A treatment plan can contain one or more treatment sessions.
- Each treatment plan has a total cost.
- A discount may be applied to the total plan cost.
- The system calculates the final cost after applying the discount.
- A treatment plan must contain at least one session.

### Treatment Sessions
- Each session belongs to exactly one treatment plan.
- Each session has a scheduled date and planned treatment details.
- The system initially distributes the final plan cost equally among all sessions.
- The amount allocated to a session is an initial organizational amount, not a mandatory payment.
- The patient may pay more or less than the allocated amount during a session.

### Payment Tracking and Allocation
- Payments are recorded for sessions belonging to the treatment plan.
- The system keeps a record of the actual payments made.
- After each payment is recorded, the system recalculates the remaining plan balance.
- The remaining balance is then distributed equally among the remaining sessions.
- Previous payment records remain unchanged when the allocation is recalculated.
- The system tracks the total amount paid and the remaining balance for the treatment plan.

### Treatment Plan Completion
A treatment plan is considered complete only when all its sessions have been completed and the full final cost has been paid.

## Why
- Grouping sessions under one treatment plan provides a complete view of the patient's treatment history.
- Doctors in the same clinic can understand what has been completed and what remains, even if another doctor continues the patient's treatment.
- It helps clinics track treatment progress, total costs, payments, and outstanding balances in one place.
- Equal initial allocation provides a clear starting point, while automatic redistribution keeps the remaining session allocations aligned with actual payments.
- Keeping actual payment records unchanged preserves an accurate payment history.

## Options we rejected
- Recording each visit as a separate treatment: This makes it harder to follow the complete treatment history, track progress across visits, and understand the total cost and remaining balance under one treatment plan.

## Consequences

### Positive consequences
- Related treatment sessions are organized under one plan.
- Doctors can follow the patient's treatment progress more easily.
- The clinic can track the total plan cost, actual payments, and remaining balance.
- Session allocations adjust automatically as payments are recorded.
- Actual payment history remains accurate and unchanged.

### Considerations
- The amount allocated to a session may change after a payment is recorded.
- The allocated amount is not a required payment amount; it is an organizational distribution of the remaining balance.
- The system must distinguish between allocated amounts and actual payments.