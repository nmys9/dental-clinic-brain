import { HttpException, HttpStatus } from '@nestjs/common';

export interface ErrorDetail {
  code: string;
  message: string;
  field?: string;
}

/** Response body: the first error, plus every error when a form has several. */
export class ApiError extends HttpException {
  constructor(status: HttpStatus, errors: ErrorDetail | ErrorDetail[]) {
    const list = Array.isArray(errors) ? errors : [errors];
    super({ ...list[0], errors: list }, status);
  }
}
