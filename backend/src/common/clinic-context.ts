import { Inject, Injectable, Scope } from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import type { Request } from 'express';

export type ClinicRequest = Request & { clinicId?: number };

/** The only source of the current clinic for feature services (ARCHITECTURE section 7). */
export abstract class ClinicContext {
  abstract readonly clinicId: number;
}

/** Reads the clinic that a guard resolved. A JWT guard can fill it later. */
@Injectable({ scope: Scope.REQUEST })
export class RequestClinicContext extends ClinicContext {
  constructor(@Inject(REQUEST) private readonly request: ClinicRequest) {
    super();
  }

  get clinicId(): number {
    if (this.request.clinicId === undefined) {
      throw new Error('Clinic context was read before a guard resolved it.');
    }
    return this.request.clinicId;
  }
}
