# ADR-001: Clinic Account Model

## Date
2026-12-17

## Status
Accepted

## Decided by
Noor (Project Team)

## Context
Dental Clinic Management System is a multi-tenant SaaS platform designed for small and medium-sized dental clinics with one to four doctors (some clinics may have only one or two doctors). It helps clinics manage patient records, treatment plans, appointments, treatment visits, and payments in one place instead of relying on paper notebooks and manual processes.

Each clinic registered on the system has its own independent data separated from other clinics. Within a clinic, both the Clinic Owner and the clinic's doctors use the system.

## Decision
Each dental clinic uses one shared clinic account. Doctors are managed as records within the clinic and do not have separate login accounts in the current version.

When creating treatment plans or recording treatments, the doctor is selected from the clinic's doctor records.

## Why
- The system is a multi-tenant SaaS platform in which each clinic has its own account and its data is separated from other clinics.
- Adding separate login accounts for every doctor would make account and access management more complex in the first version.
- Because the system targets small and medium-sized clinics—some with only one or two doctors—managing the clinic through one shared account is a simpler approach for the current version.
- Adding doctors as records within the clinic allows their names to be selected when creating treatment plans or recording treatments.
- Separate doctor accounts may be considered in the future, while the current version focuses on managing the clinic through one shared account.

## Options we rejected
- **Separate login account for each doctor within the clinic (in addition to the clinic account):**
  - Rejected to keep the first version simple and avoid the additional complexity of managing multiple accounts and access permissions for each doctor.
  - Rejected to simplify the clinic's workflow, where the Clinic Owner manages the clinic information and adds doctors' records, and the doctor can be selected from the clinic's doctor records when creating a treatment plan or recording a treatment.
  - Not needed in the current scope for the initial target audience, which includes small clinics with only one or two doctors, though it may be considered in future versions.

## Consequences
- The shared clinic account makes the system simpler to use and manage in the current version.
- The Clinic Owner can manage the clinic information and add doctors as records.
- Doctors can access shared patient records and view treatment history through the shared clinic account, and the doctor is selected from the clinic's doctor records when creating a treatment plan or recording a treatment.
- Doctors do not have separate login accounts, so they all use the same clinic account to access the system.
- If separate doctor accounts are added in the future, the account management approach will need to be extended to support them.
