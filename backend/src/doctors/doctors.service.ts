import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ClinicContext } from '../common/clinic-context.js';
import { type Doctor, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { DOCTOR_MESSAGES } from './doctor.messages.js';
import { type DoctorInput, normalizeDoctorNameKey } from './doctor.schemas.js';

export type DoctorView = Omit<Doctor, 'clinicId' | 'normalizedName'>;

@Injectable()
export class DoctorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clinic: ClinicContext,
  ) {}

  async create(input: DoctorInput): Promise<DoctorView> {
    const normalizedName = normalizeDoctorNameKey(input.name);
    await this.rejectDuplicate(normalizedName);
    const doctor = await this.save(() =>
      this.prisma.doctor.create({
        data: { ...input, normalizedName, clinicId: this.clinic.clinicId },
      }),
    );
    return toView(doctor);
  }

  async list(): Promise<{ items: DoctorView[] }> {
    const doctors = await this.prisma.doctor.findMany({
      where: { clinicId: this.clinic.clinicId },
      orderBy: [{ normalizedName: 'asc' }, { id: 'asc' }],
    });
    return { items: doctors.map(toView) };
  }

  async get(id: number): Promise<DoctorView> {
    const doctor = await this.requireOwnDoctor(id);
    return toView(doctor);
  }

  async update(id: number, input: DoctorInput): Promise<DoctorView> {
    await this.requireOwnDoctor(id);
    const normalizedName = normalizeDoctorNameKey(input.name);
    await this.rejectDuplicate(normalizedName, id);
    const doctor = await this.save(() =>
      this.prisma.doctor.update({
        where: { id, clinicId: this.clinic.clinicId },
        data: { ...input, normalizedName },
      }),
    );
    return toView(doctor);
  }

  private async requireOwnDoctor(id: number): Promise<Doctor> {
    const doctor = await this.prisma.doctor.findUnique({ where: { id } });
    if (!doctor) throw notFound();
    if (doctor.clinicId !== this.clinic.clinicId) {
      throw new ApiError(HttpStatus.FORBIDDEN, {
        code: 'M56',
        message: DOCTOR_MESSAGES.M56,
      });
    }
    return doctor;
  }

  private async rejectDuplicate(normalizedName: string, exceptId?: number): Promise<void> {
    const existing = await this.prisma.doctor.findFirst({
      where: {
        clinicId: this.clinic.clinicId,
        normalizedName,
        ...(exceptId !== undefined && { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (existing) throw duplicate();
  }

  private async save(write: () => Promise<Doctor>): Promise<Doctor> {
    try {
      return await write();
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw duplicate();
      if (isPrismaError(error, 'P2025')) throw notFound();
      throw error;
    }
  }
}

function toView({ clinicId: _clinicId, normalizedName: _normalizedName, ...doctor }: Doctor): DoctorView {
  return doctor;
}

function notFound(): ApiError {
  return new ApiError(HttpStatus.NOT_FOUND, {
    code: 'M55',
    message: DOCTOR_MESSAGES.M55,
  });
}

function duplicate(): ApiError {
  return new ApiError(HttpStatus.CONFLICT, {
    code: 'M52',
    message: DOCTOR_MESSAGES.M52,
  });
}

function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
