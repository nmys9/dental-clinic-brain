# Features Overview

## 1. Purpose

This document describes the two main features selected for the first version (MVP) of the Dental Clinic Management System.

It provides a shared understanding of each feature, its main goal, users, expected behavior, and scope before creating the detailed Feature Specifications.

The two features are:

1. Patient Management
2. Treatment Plan & Session Management

Patient Management should be implemented first because treatment plans must be linked to existing patient records.

## 2. Shared Project Context

The Dental Clinic Management System is a multi-tenant SaaS platform for small and medium-sized dental clinics with one to four doctors.

Each clinic has one shared account, and its data is separated from other clinics.

### Users

Both the Clinic Owner and doctors can use the two features through the shared clinic account.

Doctors are managed as records within the clinic and do not have separate login accounts in the current version.

## 3. Feature 001: Patient Management

**Assigned to:** Team Member Tala

### 3.1 Goal

Allow the Clinic Owner and doctors to create, manage, search, and maintain patient records within the clinic.

Patient records will be used when creating treatment plans and recording patient-related information.

### 3.2 Main User Scenarios

- Create a new patient record.
- View patient information.
- Update patient information.
- Search for patients by name or phone number.
- Delete a patient record when no treatment plans or previous payments are associated with it and when it was created by mistake.
- Prevent duplicate patient records based on the patient's name and phone number.

### 3.3 Patient Information

| Field         | Required | Description                                        |
| ------------- | -------- | -------------------------------------------------- |
| Full Name     | Yes      | Patient's full name.                               |
| Phone Number  | Yes      | Patient's contact number.                          |
| Date of Birth | Yes      | Patient's date of birth.                           |
| Gender        | Yes      | Male or Female.                                    |
| Address       | No       | Patient's address.                                 |
| Medical Notes | No       | Additional medical information or notes.           |
| Created At    | Yes      | Date and time when the patient record was created. |

### 3.4 Business Rules

- Every patient record belongs to one clinic.
- Patient records are shared within the clinic.
- Full Name, Phone Number, Date of Birth, and Gender are required.
- Address and Medical Notes are optional.
- Duplicate detection uses the patient's name and phone number together.
- Patient information can be updated.
- A patient can only be deleted if no treatment plans or previous payments are associated with the record and when patient records created by mistake.
- The system must reject deletion when treatment plans or previous payments exist.
- Patients can be searched by name, phone number, or both.

### 3.5 Patient History

The patient history page is not included in the current scope.

A future version may display:

- Treatment Plans.
- Treatment Sessions.
- Completed Treatments.
- Payments.
- Remaining Balances.

### 3.6 Out of Scope

- Patient History page.
- Patient Attachments, such as X-rays and medical files.
- Appointment Booking.
- WhatsApp Reminders.

---

## 4. Feature 002: Treatment Plan & Session Management

**Assigned to:** Team Member Noor

### 4.1 Goal

Allow the Clinic Owner and doctors to create and manage treatment plans for patients, organize treatments into sessions, record payments, and track the remaining balance.

### 4.2 Main User Scenarios

- Create a treatment plan for an existing patient.
- Select the responsible doctor.
- Select a treatment from the clinic's predefined treatment list.
- Define the treatment plan details and cost.
- Divide the treatment into one or more sessions.
- Schedule session dates and describe the planned treatment steps.
- Record one payment for each session.
- Automatically calculate the total paid amount and remaining balance.
- Redistribute the remaining balance among future sessions after each payment.
- Update treatment plan information when allowed.
- Add or remove sessions when needed.
- Track the overall treatment plan status.

### 4.3 Treatment Plan Information

Each treatment plan contains:

| Field              | Description                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Patient            | The patient receiving the treatment.                                                                                                                          |
| Responsible Doctor | The doctor responsible for the treatment plan.                                                                                                                |
| Created At         | The date and time when the plan was created.                                                                                                                  |
| Treatment          | One treatment selected from the clinic's predefined treatment list.                                                                                           |
| Description        | Additional details about the treatment plan.                                                                                                                  |
| Full Cost          | The read-only fixed price (in USD, 2 decimal places) of the selected treatment when the plan is created. Cannot be manually overridden.                       |
| Discount           | An optional whole-number percentage discount (0% to 50%; defaults to 0%). Decimal and negative values are not allowed.                                        |
| Final Cost         | The cost after applying the discount, calculated as `Full Cost - (Full Cost × Discount Percentage / 100)`, in USD (2 decimal places, standard round-half-up). |
| Status             | Active, Completed, or Cancelled.                                                                                                                              |

### 4.4 Treatment and Session Structure

A treatment plan represents one main treatment.

For example, if a patient needs a dental filling and a tooth extraction, two separate treatment plans should be created.

Each treatment is selected from the clinic's predefined treatment list, which contains treatments and their fixed prices.

A treatment may require one or multiple sessions.

Each session belongs to exactly one treatment plan.

Each session contains:

- Scheduled Visit Date.
- Planned Treatment Details.
- Allocated Amount.
- Payment Amount.

The treatment steps within a session are described using free text entered by the doctor. They are not selected from the predefined treatment list.

For example, a Root Canal Treatment plan may contain:

- Session 1: Clean the root canals and place a temporary filling.
- Session 2: Complete the treatment and place the permanent filling.

### 4.5 Cost and Payment Rules

- All monetary amounts are in USD and use 2 decimal places. When a calculation produces more than 2 decimal places, use standard round-half-up rounding to 2 decimal places.
- Each treatment plan has a read-only Full Cost determined by the selected treatment's predefined price. Users cannot manually override Full Cost; it changes only when a different treatment is selected, subject to the treatment plan editing rules.
- An optional percentage-based discount may be applied to the Full Cost. The default discount is 0%.
- Only whole-number discount percentages are allowed (no decimal percentages), within the range 0% to 50%. A negative discount or a discount greater than 50% must be rejected.
- Final Cost = Full Cost - (Full Cost × Discount Percentage / 100).
- The system initially divides the Final Cost equally among all sessions.
- Each session has an allocated amount, but this amount is not a mandatory payment amount.
- The patient may pay less than or more than the initially allocated amount.
- Only one payment can be recorded per session.
- A payment cannot exceed the remaining balance of the treatment plan.
- After each payment, the system recalculates the remaining balance.
- The remaining balance is redistributed equally among the remaining sessions.
- If no payment is recorded for a session, its unpaid amount is included in the balance redistributed to future sessions.
- If the final session is completed without paying the full remaining balance, the unpaid amount remains outstanding on the treatment plan.
- The system calculates Total Paid as the sum of payments recorded across all sessions.
- Remaining Balance = Final Cost - Total Paid.
- The system must not allow payments that create an extra credit balance.

### 4.6 Price Handling

The treatment plan should keep the treatment price that was used when the plan was created.

If the clinic changes the price of a treatment in its predefined treatment list, existing treatment plans must keep their original prices.

The new price applies to newly created treatment plans.

### 4.7 Updating Treatment Plans

- On `Active` plans before recording any payment, the clinic user can update the selected treatment and discount. Full Cost is read-only and updates automatically only when the selected treatment changes.
- After a payment has been recorded, the treatment, Full Cost, and discount cannot be changed.
- On `Active` plans, the plan description can be updated; `Cancelled` and `Completed` plans are read-only.
- Session visit dates can be updated.
- New sessions can be added.
- A session can be deleted if it has not been performed and has no recorded payment.
- The treatment plan creation date cannot be changed.
- The original session creation dates cannot be changed.

### 4.8 Treatment Plan Status

Each treatment plan has one of the following statuses:

- Active
- Completed
- Cancelled

Individual session statuses are not required in the current version.

### 4.9 Out of Scope

- Appointment Booking before the patient visits the clinic.
- WhatsApp Reminders.
- Patient Attachments, such as X-rays.
- Dental Chart (Odontogram).
- Separate Doctor Login Accounts.
- Patient History page.

---

## 5. Implementation Order

The features should be implemented in the following order:

1. **Patient Management:** Create and maintain patient records.
2. **Treatment Plan & Session Management:** Create treatment plans linked to existing patients and manage their sessions and payments.

## 6. Related Architecture Decisions

- **ADR-001: Clinic Account Model** — Defines the shared clinic account and how doctors are managed.
- **ADR-002: Treatment Plan Structure** — Defines the relationship between treatment plans and their sessions, including cost and payment organization.

## 7. Notes

This document provides an overview of the selected features.

Detailed business rules, exact validation messages, user stories, acceptance criteria, and test scenarios must be documented in the individual Feature Specifications.

Any unclear behavior must be discussed and confirmed before being added as a final requirement.
