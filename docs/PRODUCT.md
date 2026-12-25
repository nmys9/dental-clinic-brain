# Product — Dental Clinic Management System

## Why it exists (the problem)

Small and medium-sized dental clinics often rely on paper notebooks and manual processes to manage patient records, treatment plans, appointments, treatment visits, and payments.

This makes it difficult to keep patient records organized, follow treatment progress across multiple visits, track completed treatments, monitor payments, and calculate remaining balances.

Managing this information manually also makes it harder to keep clinic information organized and accessible in one place.

The Dental Clinic Management System aims to help clinics organize these daily operations through one system.

## North Star

Help small and medium-sized dental clinics manage patient records, treatment plans, appointments, visits, and payments in one place, while keeping treatment progress and outstanding balances easy to track.

## Target Customers

Small and medium-sized dental clinics with one to four doctors.

## Users

| Who | What they need |
|-----|-----|
| Clinic Owner / Account Holder | Manage the clinic's information, doctors, predefined treatments, patients, and treatment plans through the shared clinic account. |
| Doctors (1–4) | Access patient records, create treatment plans, record completed treatments and notes during visits, and track treatment progress through the shared clinic account. |

Account Model: Each clinic has one shared account. The clinic owner and doctors use this account with equal permissions. Doctors are managed as records within the clinic and do not have separate login accounts in the current version.

## Glossary (use these words consistently)

| Word | Meaning |
|------|------|
| Clinic | A dental clinic registered on the system with its own independent data. |
| Clinic Account | The shared account used by the clinic to access and manage its information. |
| Doctor | A doctor whose record is managed within the clinic. Doctors do not have separate accounts in the current version. |
| Patient | A person whose medical and treatment records are managed by the clinic. |
| Treatment Plan | A plan created by a doctor that defines the planned treatment, its costs, any discount, and its sessions. |
| Treatment Session | One visit within a treatment plan, where the completed treatment, notes, and amount paid are recorded. |
| Appointment | A scheduled visit for a patient at the clinic. |
| Payment | An amount paid by a patient and recorded as part of a treatment session. |
| Remaining Balance | The amount still owed by the patient for a treatment plan after subtracting recorded payments from its final cost after discounts. |

## Not our goals

The following features are outside the scope of the current version and may be considered for future development:

-WhatsApp Reminders:Sending appointment reminders through WhatsApp.
-Patient Attachments:Uploading and storing X-rays and other medical files.
-Dental Chart (Odontogram):Providing a visual chart to document the condition of each tooth.
-Individual Doctor Accounts:Providing separate login accounts for doctors. All doctors use the clinic's shared account in the current version.

The system is currently focused on small and medium-sized dental clinics with one to four doctors.