# Spec 001: Patient Management

Status: approved · Owner: TALA SALIM · Decisions: ADR-001, ADR-002 


## North Star

Enable users of the clinic's shared account to create, view, and search patient records within the clinic, while ensuring that patient information is accurate, isolated to the clinic, and available throughout the patient's treatment journey.

Patient records must remain available after treatment is completed, with the ability to close patient files without permanently deleting their history.

## User Stories

### US1 – Create Patient

As a clinic user, I want to create a new patient record through the clinic's shared account so that the patient's information can be stored and used by the clinic.

### US2 – View Patients

As a clinic user, I want to view all patient records in the clinic so that I can access the information needed to provide treatment.

### US3 – Search Patients

As a clinic user, I want to search for patients by name or phone number so that I can find patient records easily.

### US4 – Update Patient Information

As a clinic user, I want to update patient information when necessary so that patient records remain accurate.

### US5 – Delete Incorrect Patient Records

As a clinic user, I want to delete a patient record that was created by mistake so that incorrect records can be removed.

### US6 – Close Patient File

As a clinic user, I want to close a patient's file after completing all treatment sessions and payments so that the patient's treatment journey can be marked as completed.

## Business Rules

### Patient Information

R1 – Required Patient Name
- Full Name is required.
- The name must include the patient's first name and family name.
- Arabic and English letters are accepted.
- Numbers and symbols are not allowed.

R2 – Name Space Normalization
- The system automatically removes leading and trailing spaces.
- Multiple consecutive spaces between words are replaced with a single space.

R3 – Required Phone Number
- Phone Number is required.
- Phone numbers from all countries are supported.
- The user selects a country from a country-code dropdown.
- The system automatically displays the selected country's calling code.
- The system validates the local phone number according to the selected country's numbering rules.
- A leading `+` is allowed for the international calling code.
- The phone number digits must be entered without spaces or hyphens.

R4 – Required Date of Birth
- Date of Birth is required.
- Patients of all ages are accepted.
- No minimum or maximum age restriction is applied.
- Future dates are not allowed.

R5 – Required Gender
- Gender is required.
- The only allowed values are:
  - Male
  - Female

R6 – Optional Patient Information
- Address is optional.
- Medical Notes are optional.

### Duplicate Prevention

R7 – Duplicate Patient Detection
- Duplicate detection is based on Full Name and Phone Number together.
- If a patient with the same Full Name and Phone Number already exists in the same clinic, the system must prevent creating the new record.
- The system must display a duplicate-patient message.
- Matching only the name or only the phone number does not prevent creating a new patient record.

### Search and Viewing

R8 – Patient Search
- Users sharing the clinic account can search for patients within their clinic.
- Search can be performed using the patient's name or phone number.
- Name search supports partial matching.
- Entering a complete name can return the corresponding complete-name match.
- Users can search using either name or phone number; both are not required.

R9 – Patient Viewing Permissions
- All users sharing the clinic account can view all patient records within their clinic.
- Patient records are shared within the clinic.

### Update Permissions

R10 – Patient Update Permissions
- Any user accessing the clinic's shared account can update patient information within their clinic.
- Attempting to update a patient record belonging to another clinic must be rejected (M10).
- Clinic users can update:
  - Full Name
  - Phone Number
  - Date of Birth
  - Gender
  - Address
  - Medical Notes
- Clinic users may correct incorrectly entered patient information.
- Updating Full Name or Phone Number must trigger duplicate detection again.
- Updating patient information does not modify treatment plans or payment records.

### Deletion and File Closure

R11 – Patient Deletion
- Patient records must not be permanently deleted as part of normal clinic operations.
- Permanent deletion is allowed only when a patient record was created by mistake.
- Any user accessing the clinic's shared account can delete such incorrect records within their clinic.
- Attempting to delete a patient record belonging to another clinic must be rejected (M11).
- Completing treatment is not a reason to delete a patient record.

R12 – Patient File Closure
- A patient file can be closed after the patient's treatment is completed.
- Closing a patient file does not permanently delete the patient record or its history.
- Any user accessing the clinic's shared account can close a patient file.
- A patient file cannot be closed while any treatment session remains incomplete.
- A patient file cannot be closed while any payment balance remains outstanding.
- All treatment sessions must be completed and all payments must be settled before closing the file.

### Creation Permissions and System Fields

R13 – Patient Creation Permissions
- Any user accessing the clinic's shared account can create patient records within their clinic.

R14 – Created At
- The system automatically generates the Created At value when a patient record is created.
- Created At cannot be manually changed.
- No clinic user can modify this value.
- Created At remains unchanged throughout the record's lifetime.

### Language and Theme

R15 – Interface Language and Theme
- The system interface supports English only.
- User-facing messages are displayed in English.
- The system supports Light Mode and Dark Mode.
- The selected theme does not change patient-management business rules.

## Exact Messages

The following are proposed messages for the first specification draft. Their wording should be reviewed by the project owner.

| ID | Trigger / Context | Exact Message |
|---|---|---|
| **M1** | Patient created successfully | `Patient created successfully.` |
| **M2** | Duplicate patient | `Patient already exists.` |
| **M3** | Required name missing | `Full Name is required.` |
| **M4** | Invalid name | `Please enter a valid name.` |
| **M5** | Required phone missing | `Phone Number is required.` |
| **M6** | Invalid phone | `Please enter a valid phone number.` |
| **M7** | Required DOB missing | `Date of Birth is required.` |
| **M8** | Future DOB | `Date of Birth cannot be in the future.` |
| **M9** | Required gender missing | `Gender is required.` |
| **M10** | User attempts to update a patient belonging to another clinic | `You do not have permission to update this patient.` |
| **M11** | User attempts to delete a patient belonging to another clinic | `You do not have permission to delete this patient.` |
| **M12** | Patient updated successfully | `Patient information updated successfully.` |
| **M13** | Patient deleted successfully | `Patient record deleted successfully.` |
| **M14** | Patient file closed successfully | `Patient file closed successfully.` |
| **M15** | Incomplete treatment sessions | `All treatment sessions must be completed before closing the patient file.` |
| **M16** | Outstanding balance | `All outstanding payments must be settled before closing the patient file.` |

## Acceptance Criteria

-AC1 Given valid patient information entered by a user accessing the clinic's shared account, then the patient record is created successfully and Created At is generated automatically (R13, R14).
-AC2 Given an empty Full Name, Phone Number, Date of Birth, or Gender, then the patient record is rejected with the corresponding required-field message (R1, R3, R4, R5).
-AC3 Given a patient name containing numbers or symbols, then the patient record is rejected with "Please enter a valid name" (R1).
-AC4 Given a patient name with leading, trailing, or repeated spaces, then the spaces are normalized to a single space between words before saving (R2).
-AC5 Given a phone number that does not match the selected country's numbering rules, then the patient record is rejected with "Please enter a valid phone number" (R3).
-AC6 Given a Date of Birth in the future, then the patient record is rejected with "Date of Birth cannot be in the future" (R4).
-AC7 Given a Gender value other than Male or Female, then the patient record is rejected (R5).
-AC8 Given an existing patient with the same Full Name and Phone Number in the same clinic, then creating another patient record is rejected with "Patient already exists" (R7).
-AC9 Given an existing patient with only the same Full Name or only the same Phone Number, then the new patient record is allowed (R7).
-AC10 Given a partial patient name or phone number as a search input, then the system displays matching patient records (R8).
-AC11 Given a user accessing the clinic's shared account updating a patient record within their clinic, then the update is allowed when valid data is provided (R10).
-AC12 Given a clinic user updating valid patient information, then the changes are saved successfully (R10).
-AC13 Given a clinic user changing a patient's Full Name or Phone Number to values that match another patient in the same clinic, then the update is rejected with "Patient already exists" (R7, R10).
-AC14 Given a user accessing the clinic's shared account deleting a patient record created by mistake within their clinic, then the deletion is allowed (R11).
-AC15 Given a clinic user attempting to delete a patient record that was not created by mistake, then permanent deletion is rejected (R11).
-AC16 Given a patient with at least one incomplete treatment session, then closing the patient file is rejected (R12).
-AC17 Given a patient with an outstanding payment balance, then closing the patient file is rejected (R12).
-AC18 Given a patient with all treatment sessions completed and all payments settled, then a clinic user can close the patient file without permanently deleting the patient record (R12).
-AC19 Given a clinic user updating a patient record, then the Created At value remains unchanged (R14).
-AC20 Given a patient record belonging to Clinic B, when a user in Clinic A attempts to (a) update that patient record or (b) delete that patient record, then the update is rejected with M10 for (a) and the deletion is rejected with M11 for (b), and Clinic B's patient record remains unchanged and unexposed (R10, R11).

## Out of Scope

The following items are outside the scope of this feature:

- Patient History page as a separate feature.
- Patient Attachments such as X-rays and medical files.
- Appointment Booking.
- WhatsApp Reminders.
- Treatment Plan Management.
- Treatment Session