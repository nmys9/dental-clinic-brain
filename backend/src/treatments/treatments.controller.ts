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
import { TREATMENT_MESSAGES } from './treatment.messages.js';
import {
  type TreatmentInput,
  treatmentInputSchema,
  type TreatmentListQuery,
  treatmentListQuerySchema,
} from './treatment.schemas.js';
import { TreatmentsService } from './treatments.service.js';

const treatmentBody = new ZodValidationPipe(treatmentInputSchema, TREATMENT_MESSAGES);

const treatmentId: PipeTransform<string, number> = {
  transform(value) {
    const id = /^\d+$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > 2_147_483_647) {
      throw new ApiError(HttpStatus.NOT_FOUND, {
        code: 'M67',
        message: TREATMENT_MESSAGES.M67,
      });
    }
    return id;
  },
};

@Controller('treatments')
export class TreatmentsController {
  constructor(private readonly treatments: TreatmentsService) {}

  @Post()
  async create(@Body(treatmentBody) input: TreatmentInput) {
    return { message: TREATMENT_MESSAGES.M58, treatment: await this.treatments.create(input) };
  }

  @Get()
  list(@Query(new ZodValidationPipe(treatmentListQuerySchema)) query: TreatmentListQuery) {
    return this.treatments.list(query);
  }

  @Get(':id')
  get(@Param('id', treatmentId) id: number) {
    return this.treatments.get(id);
  }

  @Put(':id')
  async update(@Param('id', treatmentId) id: number, @Body(treatmentBody) input: TreatmentInput) {
    return { message: TREATMENT_MESSAGES.M65, treatment: await this.treatments.update(id, input) };
  }
}
