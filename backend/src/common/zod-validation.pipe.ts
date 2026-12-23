import { HttpStatus, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
import { ApiError, ErrorDetail } from './api-error.js';

/**
 * Validates input against a Zod schema. Schemas use a message code (e.g. "M3")
 * as the issue message, and `messages` maps that code to its exact text. Only the
 * first issue of each field is returned.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(
    private readonly schema: ZodType<T>,
    private readonly messages: Record<string, string> = {},
  ) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;

    const errors = new Map<string, ErrorDetail>();
    for (const issue of result.error.issues) {
      const field = issue.path.join('.');
      if (errors.has(field)) continue;
      const text = this.messages[issue.message];
      errors.set(field, {
        code: text ? issue.message : 'INVALID_INPUT',
        message: text ?? issue.message,
        field: field || undefined,
      });
    }
    throw new ApiError(HttpStatus.BAD_REQUEST, [...errors.values()]);
  }
}
