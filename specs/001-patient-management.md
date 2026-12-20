# Spec 001: Patient Management

Status: approved · Owner: TALA SALIM · Decisions: ADR-001, ADR-002 


## North Star

Enable clinic administrators and doctors to create, view, and search patient records within the clinic, while ensuring that patient information is accurate, protected from unauthorized changes, and available throughout the patient's treatment journey.

Patient records must remain available after treatment is completed, with the ability to close patient files without permanently deleting their history.

## User Stories

### US1 – Create Patient

As an Admin or Doctor, I want to create a new patient record so that the patient's information can be stored and used by the clinic.

### US2 – View Patients

As an Admin or Doctor, I want to view all patient records in the clinic so that I can access the information needed to provide treatment.

### US3 – Search Patients

As an Admin or Doctor, I want to search for patients by name or phone number so that I can find patient records easily.

### US4 – Update Patient Information

As an Admin, I want to update patient information when necessary so that patient records remain accurate.

### US5 – Delete Incorrect Patient Records

As an Admin, I want to delete a patient record that was created by mistake so that incorrect records can be removed.

### US6 – Close Patient File

As an Admin or Doctor, I want to close a patient's file after completing all treatment sessions and payments so that the patient's treatment journey can be marked as completed.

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
- Admins and Doctors can search for patients.
- Search can be performed using the patient's name or phone number.
- Name search supports partial matching.
- Entering a complete name can return the corresponding complete-name match.
- Users can search using either name or phone number; both are not required.

R9 – Patient Viewing Permissions
- Admins can view all patient records within their clinic.
- Doctors can view all patient records within their clinic.
- Patient records are shared within the clinic.

### Update Permissions

R10 – Patient Update Permissions
- Only Admins can update patient information.
- Doctors cannot update patient records.
- Admins can update:
  - Full Name
  - Phone Number
  - Date of Birth
  - Gender
  - Address
  - Medical Notes
- Admins may correct incorrectly entered patient information.
- Updating Full Name or Phone Number must trigger duplicate detection again.
- Updating patient information does not modify treatment plans or payment records.

### Deletion and File Closure

R11 – Patient Deletion
- Patient records must not be permanently deleted as part of normal clinic operations.
- Permanent deletion is allowed only when a patient record was created by mistake.
- Only Admins can delete such incorrect records.
- Doctors cannot delete patient records.
- Completing treatment is not a reason to delete a patient record.

R12 – Patient File Closure
- A patient file can be closed after the patient's treatment is completed.
- Closing a patient file does not permanently delete the patient record or its history.
- Both Admins and Doctors can close a patient file.
- A patient file cannot be closed while any treatment session remains incomplete.
- A patient file cannot be closed while any payment balance remains outstanding.
- All treatment sessions must be completed and all payments must be settled before closing the file.

### Creation Permissions and System Fields

R13 – Patient Creation Permissions
- Both Admins and Doctors can create patient records.

R14 – Created At
- The system automatically generates the Created At value when a patient record is created.
- Created At cannot be manually changed.
- Neither Admins nor Doctors can modify this value.
- Created At remains unchanged throughout the record's lifetime.

### Language and Theme

R15 – Interface Language and Theme
- The system supports Arabic and English.
- User-facing messages are displayed according to the currently selected application language.
- The system supports Light Mode and Dark Mode.
- The selected theme does not change patient-management business rules.

## Exact Messages

The following are proposed messages for the first specification draft. Their wording should be reviewed by the project owner.

| Situation | English | Arabic |
|---|---|---|
| Patient created successfully | Patient created successfully. | تمت إضافة المريض بنجاح. |
| Duplicate patient | Patient already exists. | المريض موجود مسبقاً. |
| Required name missing | Full Name is required. | الاسم الكامل مطلوب. |
| Invalid name | Please enter a valid name. | يرجى إدخال اسم صحيح. |
| Required phone missing | Phone Number is required. | رقم الهاتف مطلوب. |
| Invalid phone | Please enter a valid phone number. | يرجى إدخال رقم هاتف صحيح. |
| Required DOB missing | Date of Birth is required. | تاريخ الميلاد مطلوب. |
| Future DOB | Date of Birth cannot be in the future. | لا يمكن أن يكون تاريخ الميلاد في المستقبل. |
| Required gender missing | Gender is required. | الجنس مطلوب. |
| Unauthorized update | You do not have permission to update this patient. | ليس لديك صلاحية لتعديل بيانات هذا المريض. |
| Unauthorized deletion | You do not have permission to delete this patient. | ليس لديك صلاحية لحذف هذا المريض. |
| Patient updated successfully | Patient information updated successfully. | تم تحديث بيانات المريض بنجاح. |
| Patient deleted successfully | Patient record deleted successfully. | تم حذف سجل المريض بنجاح. |
| Patient file closed successfully | Patient file closed successfully. | تم إغلاق ملف المريض بنجاح. |
| Incomplete treatment sessions | All treatment sessions must be completed before closing the patient file. | يجب إكمال جميع جلسات العلاج قبل إغلاق ملف المريض. |
| Outstanding balance | All outstanding payments must be settled before closing the patient file. | يجب تسديد جميع المبالغ المستحقة قبل إغلاق ملف المريض. |

## Acceptance Criteria

-AC1 Given valid patient information entered by an Admin or Doctor, then the patient record is created successfully and Created At is generated automatically (R13, R14).
-AC2 Given an empty Full Name, Phone Number, Date of Birth, or Gender, then the patient record is rejected with the corresponding required-field message (R1, R3, R4, R5).
-AC3 Given a patient name containing numbers or symbols, then the patient record is rejected with "Please enter a valid name" (R1).
-AC4 Given a patient name with leading, trailing, or repeated spaces, then the spaces are normalized to a single space between words before saving (R2).
-AC5 Given a phone number that does not match the selected country's numbering rules, then the patient record is rejected with "Please enter a valid phone number" (R3).
-AC6 Given a Date of Birth in the future, then the patient record is rejected with "Date of Birth cannot be in the future" (R4).
-AC7 Given a Gender value other than Male or Female, then the patient record is rejected (R5).
-AC8 Given an existing patient with the same Full Name and Phone Number in the same clinic, then creating another patient record is rejected with "Patient already exists" (R7).
-AC9 Given an existing patient with only the same Full Name or only the same Phone Number, then the new patient record is allowed (R7).
-AC10 Given a partial patient name or phone number as a search input, then the system displays matching patient records (R8).
-AC11 Given a Doctor attempting to update a patient record, then the update is rejected because only Admins can update patient information (R10).
-AC12 Given an Admin updating valid patient information, then the changes are saved successfully (R10).
-AC13 Given an Admin changing a patient's Full Name or Phone Number to values that match another patient in the same clinic, then the update is rejected with "Patient already exists" (R7, R10).
-AC14 Given a Doctor attempting to delete a patient record, then the deletion is rejected (R11).
-AC15 Given an Admin deleting a patient record created by mistake, then the deletion is allowed (R11).
-AC16 Given a patient with at least one incomplete treatment session, then closing the patient file is rejected (R12).
-AC17 Given a patient with an outstanding payment balance, then closing the patient file is rejected (R12).
-AC18 Given a patient with all treatment sessions completed and all payments settled, then an Admin or Doctor can close the patient file without permanently deleting the patient record (R12).
-AC19 Given an Admin updating a patient record, then the Created At value remains unchanged (R14).
-AC20 Given a user without Admin permissions attempting to update or delete a patient record, then the action is rejected (R10, R11).

## Out of Scope

The following items are outside the scope of this feature:

- Patient History page as a separate feature.
- Patient Attachments such as X-rays and medical files.
- Appointment Booking.
- WhatsApp Reminders.
- Treatment Plan Management.
- Treatment Session