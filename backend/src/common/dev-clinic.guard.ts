import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ApiError } from './api-error.js';
import type { ClinicRequest } from './clinic-context.js';

/**
 * TEMPORARY: takes the clinic from the X-Clinic-Id header until clinic login exists.
 * It does not authenticate anyone, so it works only in development and test.
 */
@Injectable()
export class DevClinicGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!['development', 'test'].includes(process.env.NODE_ENV ?? '')) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, {
        code: 'CLINIC_LOGIN_UNAVAILABLE',
        message: 'Clinic login is not available yet.',
      });
    }

    const request = context.switchToHttp().getRequest<ClinicRequest>();
    const header = request.header('X-Clinic-Id') ?? '';
    const clinicId = /^\d{1,9}$/.test(header) ? Number(header) : 0;
    const clinic = await this.prisma.clinic.findUnique({ where: { id: clinicId } });
    if (!clinic) {
      throw new ApiError(HttpStatus.UNAUTHORIZED, {
        code: 'CLINIC_NOT_FOUND',
        message: 'X-Clinic-Id must be the ID of an existing clinic.',
      });
    }
    request.clinicId = clinic.id;
    return true;
  }
}
