/** Exact messages from Spec 001. */
export const PATIENT_MESSAGES = {
  M1: 'Patient created successfully.',
  M2: 'Patient already exists.',
  M3: 'Full Name is required.',
  M4: 'Please enter a valid name.',
  M5: 'Phone Number is required.',
  M6: 'Please enter a valid phone number.',
  M7: 'Date of Birth is required.',
  M8: 'Date of Birth cannot be in the future.',
  M9: 'Gender is required.',
  M10: 'You do not have permission to update this patient.',
  M11: 'You do not have permission to delete this patient.',
  M12: 'Patient information updated successfully.',
  M13: 'Patient record deleted successfully.',
} as const;

/** Cases that Spec 001 gives no message for. The wording is proposed, not approved. */
export const PROPOSED_PATIENT_MESSAGES = {
  PATIENT_NOT_FOUND: 'The requested patient could not be found.',
  PATIENT_DELETE_NOT_CONFIRMED:
    'A patient record can only be deleted if it was created by mistake.',
  PATIENT_HAS_TREATMENT_PLANS:
    'This patient record cannot be deleted because it has treatment plans or payments.',
} as const;
