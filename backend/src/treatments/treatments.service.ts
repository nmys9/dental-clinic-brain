import { HttpStatus, Injectable } from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ClinicContext } from '../common/clinic-context.js';
import { type PredefinedTreatment, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { TREATMENT_MESSAGES } from './treatment.messages.js';
import {
  normalizeTreatmentNameKey,
  type TreatmentInput,
  type TreatmentListQuery,
} from './treatment.schemas.js';

export const TREATMENTS_PER_PAGE = 10;

export type TreatmentView = Omit<PredefinedTreatment, 'clinicId' | 'normalizedName' | 'price'> & {
  price: string;
};

@Injectable()
export class TreatmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clinic: ClinicContext,
  ) {}

  async create(input: TreatmentInput): Promise<TreatmentView> {
    const normalizedName = normalizeTreatmentNameKey(input.name);
    await this.rejectDuplicate(normalizedName);
    const treatment = await this.save(() =>
      this.prisma.predefinedTreatment.create({
        data: { ...input, normalizedName, clinicId: this.clinic.clinicId },
      }),
    );
    return toView(treatment);
  }

  async list({ page }: TreatmentListQuery) {
    const where: Prisma.PredefinedTreatmentWhereInput = { clinicId: this.clinic.clinicId };
    const [total, treatments] = await Promise.all([
      this.prisma.predefinedTreatment.count({ where }),
      this.prisma.predefinedTreatment.findMany({
        where,
        orderBy: [{ normalizedName: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * TREATMENTS_PER_PAGE,
        take: TREATMENTS_PER_PAGE,
      }),
    ]);
    return {
      items: treatments.map(toView),
      page,
      pageSize: TREATMENTS_PER_PAGE,
      total,
      totalPages: Math.max(1, Math.ceil(total / TREATMENTS_PER_PAGE)),
    };
  }

  async get(id: number): Promise<TreatmentView> {
    const treatment = await this.requireOwnTreatment(id);
    return toView(treatment);
  }

  async update(id: number, input: TreatmentInput): Promise<TreatmentView> {
    await this.requireOwnTreatment(id);
    const normalizedName = normalizeTreatmentNameKey(input.name);
    await this.rejectDuplicate(normalizedName, id);
    const treatment = await this.save(() =>
      this.prisma.predefinedTreatment.update({
        where: { id, clinicId: this.clinic.clinicId },
        data: { ...input, normalizedName },
      }),
    );
    return toView(treatment);
  }

  private async requireOwnTreatment(id: number): Promise<PredefinedTreatment> {
    const treatment = await this.prisma.predefinedTreatment.findUnique({ where: { id } });
    if (!treatment) throw notFound();
    if (treatment.clinicId !== this.clinic.clinicId) {
      throw new ApiError(HttpStatus.FORBIDDEN, {
        code: 'M68',
        message: TREATMENT_MESSAGES.M68,
      });
    }
    return treatment;
  }

  private async rejectDuplicate(normalizedName: string, exceptId?: number): Promise<void> {
    const existing = await this.prisma.predefinedTreatment.findFirst({
      where: {
        clinicId: this.clinic.clinicId,
        normalizedName,
        ...(exceptId !== undefined && { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (existing) throw duplicate();
  }

  private async save(write: () => Promise<PredefinedTreatment>): Promise<PredefinedTreatment> {
    try {
      return await write();
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw duplicate();
      if (isPrismaError(error, 'P2025')) throw notFound();
      throw error;
    }
  }
}

function toView({
  clinicId: _clinicId,
  normalizedName: _normalizedName,
  price,
  ...treatment
}: PredefinedTreatment): TreatmentView {
  return { ...treatment, price: price.toFixed(2) };
}

function notFound(): ApiError {
  return new ApiError(HttpStatus.NOT_FOUND, {
    code: 'M67',
    message: TREATMENT_MESSAGES.M67,
  });
}

function duplicate(): ApiError {
  return new ApiError(HttpStatus.CONFLICT, {
    code: 'M60',
    message: TREATMENT_MESSAGES.M60,
  });
}

function isPrismaError(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
