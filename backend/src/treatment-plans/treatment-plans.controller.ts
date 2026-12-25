import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  type PipeTransform,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { TREATMENT_PLAN_MESSAGES } from './treatment-plan.messages.js';
import {
  type CreateTreatmentPlanInput,
  createTreatmentPlanSchema,
  type TreatmentPlanListQuery,
  treatmentPlanListQuerySchema,
  type UpdateTreatmentPlanInput,
  updateTreatmentPlanSchema,
} from './treatment-plan.schemas.js';
import { TreatmentPlansService } from './treatment-plans.service.js';

const createBody = new ZodValidationPipe(createTreatmentPlanSchema, TREATMENT_PLAN_MESSAGES);
const updateBody = new ZodValidationPipe(updateTreatmentPlanSchema, TREATMENT_PLAN_MESSAGES);

const treatmentPlanId: PipeTransform<string, number> = {
  transform(value) {
    const id = /^\d+$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > 2_147_483_647) {
      throw new ApiError(HttpStatus.NOT_FOUND, {
        code: 'M39',
        message: TREATMENT_PLAN_MESSAGES.M39,
      });
    }
    return id;
  },
};

@Controller('treatment-plans')
export class TreatmentPlansController {
  constructor(private readonly plans: TreatmentPlansService) {}

  @Post()
  async create(@Body(createBody) input: CreateTreatmentPlanInput) {
    return {
      message: TREATMENT_PLAN_MESSAGES.M31,
      treatmentPlan: await this.plans.create(input),
    };
  }

  @Get()
  list(@Query(new ZodValidationPipe(treatmentPlanListQuerySchema)) query: TreatmentPlanListQuery) {
    return this.plans.list(query);
  }

  @Get(':id')
  get(@Param('id', treatmentPlanId) id: number) {
    return this.plans.get(id);
  }

  @Put(':id')
  async update(
    @Param('id', treatmentPlanId) id: number,
    @Body(updateBody) input: UpdateTreatmentPlanInput,
  ) {
    return {
      message: TREATMENT_PLAN_MESSAGES.M36,
      treatmentPlan: await this.plans.update(id, input),
    };
  }
}
