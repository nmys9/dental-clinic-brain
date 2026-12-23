import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorDetail {
  code: string;
  message: string;
  field?: string;
}

const FALLBACK = 'Something went wrong. Please try again.';

/** The errors the backend sent, or one general error when it sent none. */
export function apiErrors(error: unknown): ApiErrorDetail[] {
  const errors = error instanceof HttpErrorResponse ? error.error?.errors : null;
  return Array.isArray(errors) && errors.length ? errors : [{ code: 'UNKNOWN', message: FALLBACK }];
}
