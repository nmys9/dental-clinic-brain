/** Exact messages from Spec 004 (and Spec 001 M6). */
export const DOCTOR_MESSAGES = {
  M6: 'Please enter a valid phone number.',
  M48: 'Doctor created successfully.',
  M49: 'Doctor name is required.',
  M50: 'Doctor phone is required.',
  M51: 'Doctor specialty is required.',
  M52: 'A doctor with this name already exists in this clinic.',
  M53: 'Doctor information updated successfully.',
  M54: 'No doctors have been added to this clinic yet.',
  M55: 'The requested doctor could not be found.',
  M56: 'You do not have permission to access this doctor.',
  M57: 'Created At is system-generated and cannot be manually set or changed.',
} as const;
