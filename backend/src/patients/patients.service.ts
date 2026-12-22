import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ClinicContext } from '../common/clinic-context.js';
import { type Patient, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PATIENT_MESSAGES, PROPOSED_PATIENT_MESSAGES } from './patient.messages.js';
import type { PatientInput, PatientListQuery } from './patient.schemas.js';

export const PATIENTS_PER_PAGE = 10;

export type PatientView = Omit<Patient, 'clinicId' | 'dateOfBirth'> & { dateOfBirth: string };

@Injectable()
export class PatientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clinic: ClinicContext,
  ) {}

  async create(input: PatientInput): Promise<PatientView> {
    await this.rejectDuplicate(input);
    const patient = await this.save(() =>
      this.prisma.patient.create({
        data: { ...toData(input), clinicId: this.clinic.clinicId },
      }),
    );
    return toView(patient);
  }

  async list({ search, page }: PatientListQuery) {
    const where: Prisma.PatientWhereInput = {
      clinicId: this.clinic.clinicId,
      ...(search && { OR: searchConditions(search) }),
    };
    const [total, patients] = await Promise.all([
      this.prisma.patient.count({ where }),
      this.prisma.patient.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * PATIENTS_PER_PAGE,
        take: PATIENTS_PER_PAGE,
      }),
    ]);
    return {
      items: patients.map(toView),
      page,
      pageSize: PATIENTS_PER_PAGE,
      total,
      totalPages: Math.max(1, Math.ceil(total / PATIENTS_PER_PAGE)),
    };
  }

  async get(id: number): Promise<PatientView> {
    const patient = await this.prisma.patient.findFirst({
      where: { id, clinicId: this.clinic.clinicId },
    });
    if (!patient) throw notFound();
    return toView(patient);
  }

  async update(id: number, input: PatientInput): Promise<PatientView> {
    await this.requireOwnPatient(id, 'M10');
    await this.rejectDuplicate(input, id);
    const patient = await this.save(() =>
      this.prisma.patient.update({
        where: { id, clinicId: this.clinic.clinicId },
        data: toData(input),
      }),
    );
    return toView(patient);
  }

  /**
   * Spec 001 R11 and FEATURES 3.4: the user must confirm that the record was created
   * by mistake, and it must have no treatment plans. Payments always belong to a
   * treatment plan (ADR-002), so the plan check covers them too.
   */
  async remove(id: number, createdByMistake: boolean): Promise<void> {
    await this.requireOwnPatient(id, 'M11');
    if (!createdByMistake) throw deletionRejected('PATIENT_DELETE_NOT_CONFIRMED');

    const plans = await this.prisma.treatmentPlan.count({ where: { patientId: id } });
    if (plans > 0) throw deletionRejected('PATIENT_HAS_TREATMENT_PLANS');

    try {
      await this.prisma.patient.delete({ where: { id, clinicId: this.clinic.clinicId } });
    } catch (error) {
      // A plan was added after the check above; the foreign key blocked the deletion.
      if (isPrismaError(error, 'P2003')) throw deletionRejected('PATIENT_HAS_TREATMENT_PLANS');
      if (isPrismaError(error, 'P2025')) throw notFound();
      throw error;
    }
  }

  private async requireOwnPatient(id: number, forbiddenCode: 'M10' | 'M11'): Promise<void> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
      select: { clinicId: true },
    });
    if (!patient) throw notFound();
    if (patient.clinicId !== this.clinic.clinicId) {
      throw new ApiError(HttpStatus.FORBIDDEN, {
        code: forbiddenCode,
        message: PATIENT_MESSAGES[forbiddenCode],
      });
    }
  }

  /** Spec 001 R7: name and phone must both match, within the same clinic. */
  private async rejectDuplicate(input: PatientInput, exceptId?: number): Promise<void> {
    const existing = await this.prisma.patient.findFirst({
      where: {
        clinicId: this.clinic.clinicId,
        fullName: input.fullName,
        phoneNumber: input.phoneNumber,
        ...(exceptId !== undefined && { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (existing) throw duplicate();
  }

  private async save(write: () => Promise<Patient>): Promise<Patient> {
    try {
      return await write();
    } catch (error) {
      // Two identical requests at once: the unique index stops the second one.
      if (isPrismaError(error, 'P2002')) throw duplicate();
      if (isPrismaError(error, 'P2025')) throw notFound();
      throw error;
    }
  }
}

function toData(input: PatientInput) {
  return { ...input, dateOfBirth: new Date(`${input.dateOfBirth}T00:00:00Z`) };
}

function toView({ clinicId: _clinicId, dateOfBirth, ...patient }: Patient): PatientView {
  return { ...patient, dateOfBirth: dateOfBirth.toISOString().slice(0, 10) };
}

function searchConditions(search: string): Prisma.PatientWhereInput[] {
  // Prisma passes % and _ to LIKE as wildcards, so escape them.
  const name = search.replace(/[\\%_]/g, '\\$&');
  const conditions: Prisma.PatientWhereInput[] = [
    { fullName: { contains: name, mode: 'insensitive' } },
  ];
  if (/^\+?\d+$/.test(search)) {
    conditions.push({ phoneNumber: { contains: search } });
    // Numbers are stored with the calling code, so "0791..." is stored as "+962791...".
    const local = search.replace(/^0+/, '');
    if (local && local !== search) conditions.push({ phoneNumber: { contains: local } });
  }
  return conditions;
}

function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

function notFound() {
  return new ApiError(HttpStatus.NOT_FOUND, {
    code: 'PATIENT_NOT_FOUND',
    message: PROPOSED_PATIENT_MESSAGES.PATIENT_NOT_FOUND,
  });
}

function duplicate() {
  return new ApiError(HttpStatus.CONFLICT, { code: 'M2', message: PATIENT_MESSAGES.M2 });
}

function deletionRejected(code: 'PATIENT_DELETE_NOT_CONFIRMED' | 'PATIENT_HAS_TREATMENT_PLANS') {
  return new ApiError(HttpStatus.CONFLICT, { code, message: PROPOSED_PATIENT_MESSAGES[code] });
}
