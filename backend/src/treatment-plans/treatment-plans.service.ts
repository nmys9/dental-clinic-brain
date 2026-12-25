import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ClinicContext } from '../common/clinic-context.js';
import { type TreatmentPlanStatus } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TREATMENT_PLAN_MESSAGES } from './treatment-plan.messages.js';
import {
  calculateFinalCost,
  type CreateTreatmentPlanInput,
  type ParsedId,
  type TreatmentPlanListQuery,
  type UpdateTreatmentPlanInput,
} from './treatment-plan.schemas.js';

export const TREATMENT_PLANS_PER_PAGE = 10;

export interface TreatmentPlanListItem {
  id: number;
  patientName: string;
  doctorName: string;
  status: TreatmentPlanStatus;
  createdAt: Date;
}

export interface TreatmentPlanView {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  treatmentId: number;
  treatmentName: string;
  description: string | null;
  fullCost: string;
  discountPercent: number;
  finalCost: string;
  status: TreatmentPlanStatus;
  createdAt: Date;
}

const planInclude = {
  patient: { select: { fullName: true } },
  doctor: { select: { name: true } },
  treatment: { select: { name: true } },
} as const;

@Injectable()
export class TreatmentPlansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clinic: ClinicContext,
  ) {}

  async create(input: CreateTreatmentPlanInput): Promise<TreatmentPlanView> {
    const clinicId = this.clinic.clinicId;

    const patientId = await this.resolveRequiredSelection(
      input.patientId,
      () => this.prisma.patient.count({ where: { clinicId } }),
      'M17',
      'M18',
      'patientId',
    );
    const doctorId = await this.resolveRequiredSelection(
      input.doctorId,
      () => this.prisma.doctor.count({ where: { clinicId } }),
      'M19',
      'M20',
      'doctorId',
    );
    const treatmentId = await this.resolveRequiredSelection(
      input.treatmentId,
      () => this.prisma.predefinedTreatment.count({ where: { clinicId } }),
      'M21',
      'M22',
      'treatmentId',
    );

    const [patient, doctor, treatment] = await Promise.all([
      this.prisma.patient.findFirst({ where: { id: patientId, clinicId }, select: { id: true } }),
      this.prisma.doctor.findFirst({ where: { id: doctorId, clinicId }, select: { id: true } }),
      this.prisma.predefinedTreatment.findFirst({
        where: { id: treatmentId, clinicId },
        select: { id: true, price: true },
      }),
    ]);

    if (!patient || !doctor || !treatment) {
      throw badRequest('M23');
    }

    const fullCost = treatment.price.toFixed(2);
    const finalCost = calculateFinalCost(fullCost, input.discountPercent);

    const created = await this.prisma.treatmentPlan.create({
      data: {
        clinicId,
        patientId,
        doctorId,
        treatmentId,
        description: input.description,
        fullCost,
        discountPercent: input.discountPercent,
        finalCost,
        status: 'Active',
      },
      include: planInclude,
    });

    return toView(created);
  }

  async list({ page }: TreatmentPlanListQuery) {
    const where = { clinicId: this.clinic.clinicId };
    const [total, plans] = await Promise.all([
      this.prisma.treatmentPlan.count({ where }),
      this.prisma.treatmentPlan.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * TREATMENT_PLANS_PER_PAGE,
        take: TREATMENT_PLANS_PER_PAGE,
        select: {
          id: true,
          status: true,
          createdAt: true,
          patient: { select: { fullName: true } },
          doctor: { select: { name: true } },
        },
      }),
    ]);

    const items: TreatmentPlanListItem[] = plans.map((p) => ({
      id: p.id,
      patientName: p.patient.fullName,
      doctorName: p.doctor.name,
      status: p.status,
      createdAt: p.createdAt,
    }));

    return {
      items,
      page,
      pageSize: TREATMENT_PLANS_PER_PAGE,
      total,
      totalPages: Math.max(1, Math.ceil(total / TREATMENT_PLANS_PER_PAGE)),
    };
  }

  async get(id: number): Promise<TreatmentPlanView> {
    const plan = await this.requireOwnPlan(id);
    return toView(plan);
  }

  async update(id: number, input: UpdateTreatmentPlanInput): Promise<TreatmentPlanView> {
    const existing = await this.requireOwnPlan(id);

    if (existing.status === 'Cancelled') {
      throw new ApiError(HttpStatus.CONFLICT, {
        code: 'M34',
        message: TREATMENT_PLAN_MESSAGES.M34,
      });
    }

    if (existing.status === 'Completed') {
      const code =
        input.status !== undefined && input.status !== 'Completed' ? 'M30' : 'M35';
      throw new ApiError(HttpStatus.CONFLICT, {
        code,
        message: TREATMENT_PLAN_MESSAGES[code],
      });
    }

    if (input.status === 'Completed') {
      throw badRequest('M29', 'status');
    }

    if (
      (input.patientId !== undefined && input.patientId !== existing.patientId) ||
      (input.doctorId !== undefined && input.doctorId !== existing.doctorId) ||
      (input.createdAt !== undefined &&
        String(input.createdAt) !== existing.createdAt.toISOString())
    ) {
      throw badRequest('M32');
    }

    if (input.treatmentId === null) {
      throw badRequest('M22', 'treatmentId');
    }
    if (input.treatmentId === 'INVALID') {
      throw badRequest('M23', 'treatmentId');
    }

    let fullCost = existing.fullCost.toFixed(2);
    if (input.treatmentId !== existing.treatmentId) {
      const treatment = await this.prisma.predefinedTreatment.findFirst({
        where: { id: input.treatmentId, clinicId: this.clinic.clinicId },
        select: { id: true, price: true },
      });
      if (!treatment) {
        throw badRequest('M23', 'treatmentId');
      }
      fullCost = treatment.price.toFixed(2);
    }

    const finalCost = calculateFinalCost(fullCost, input.discountPercent);

    const updated = await this.prisma.treatmentPlan.update({
      where: { id, clinicId: this.clinic.clinicId },
      data: {
        treatmentId: input.treatmentId,
        description: input.description,
        fullCost,
        discountPercent: input.discountPercent,
        finalCost,
      },
      include: planInclude,
    });

    return toView(updated);
  }

  private async resolveRequiredSelection(
    id: ParsedId,
    countFn: () => Promise<number>,
    emptyClinicCode: 'M17' | 'M19' | 'M21',
    missingSelectionCode: 'M18' | 'M20' | 'M22',
    field: string,
  ): Promise<number> {
    if (id === null) {
      const count = await countFn();
      const code = count === 0 ? emptyClinicCode : missingSelectionCode;
      throw badRequest(code, field);
    }
    if (id === 'INVALID') {
      throw badRequest('M23', field);
    }
    return id;
  }

  private async requireOwnPlan(id: number) {
    const plan = await this.prisma.treatmentPlan.findUnique({
      where: { id },
      include: planInclude,
    });
    if (!plan) {
      throw new ApiError(HttpStatus.NOT_FOUND, {
        code: 'M39',
        message: TREATMENT_PLAN_MESSAGES.M39,
      });
    }
    if (plan.clinicId !== this.clinic.clinicId) {
      throw new ApiError(HttpStatus.FORBIDDEN, {
        code: 'M40',
        message: TREATMENT_PLAN_MESSAGES.M40,
      });
    }
    return plan;
  }
}

function toView(plan: {
  id: number;
  patientId: number;
  doctorId: number;
  treatmentId: number;
  description: string | null;
  fullCost: { toFixed(digits: number): string };
  discountPercent: number;
  finalCost: { toFixed(digits: number): string };
  status: TreatmentPlanStatus;
  createdAt: Date;
  patient: { fullName: string };
  doctor: { name: string };
  treatment: { name: string };
}): TreatmentPlanView {
  return {
    id: plan.id,
    patientId: plan.patientId,
    patientName: plan.patient.fullName,
    doctorId: plan.doctorId,
    doctorName: plan.doctor.name,
    treatmentId: plan.treatmentId,
    treatmentName: plan.treatment.name,
    description: plan.description,
    fullCost: plan.fullCost.toFixed(2),
    discountPercent: plan.discountPercent,
    finalCost: plan.finalCost.toFixed(2),
    status: plan.status,
    createdAt: plan.createdAt,
  };
}

function badRequest(code: keyof typeof TREATMENT_PLAN_MESSAGES, field?: string): ApiError {
  return new ApiError(HttpStatus.BAD_REQUEST, {
    code,
    message: TREATMENT_PLAN_MESSAGES[code],
    ...(field ? { field } : {}),
  });
}
