/** Exact messages from Spec 005. */
export const TREATMENT_MESSAGES = {
  M58: 'Predefined treatment created successfully.',
  M59: 'Treatment name is required.',
  M60: 'A treatment with this name already exists in this clinic.',
  M61: 'Treatment description is required.',
  M62: 'Treatment description cannot exceed 1,000 characters. Please shorten your text and try again.',
  M63: 'Treatment price is required.',
  M64: 'Treatment price must be greater than 0.00 USD.',
  M65: 'Predefined treatment updated successfully.',
  M66: 'No predefined treatments have been added to this clinic yet.',
  M67: 'The requested predefined treatment could not be found.',
  M68: 'You do not have permission to access this predefined treatment.',
  M69: 'Treatment price must be a valid number greater than 0.00 USD with up to two decimal places.',
} as const;
