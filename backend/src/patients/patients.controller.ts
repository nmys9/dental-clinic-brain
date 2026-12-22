import {
  Body,
  Controller,
  Delete,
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
import { PATIENT_MESSAGES, PROPOSED_PATIENT_MESSAGES } from './patient.messages.js';
import {
  type DeletePatientQuery,
  deletePatientQuerySchema,
  type PatientInput,
  patientInputSchema,
  type PatientListQuery,
  patientListQuerySchema,
} from './patient.schemas.js';
import { PatientsService } from './patients.service.js';

const patientBody = new ZodValidationPipe(patientInputSchema, PATIENT_MESSAGES);

/** An ID that is not a number, or is too large for the database, matches no patient. */
const patientId: PipeTransform<string, number> = {
  transform(value) {
    const id = /^\d+$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > 2_147_483_647) {
      throw new ApiError(HttpStatus.NOT_FOUND, {
        code: 'PATIENT_NOT_FOUND',
        message: PROPOSED_PATIENT_MESSAGES.PATIENT_NOT_FOUND,
      });
    }
    return id;
  },
};

@Controller('patients')
export class PatientsController {
  constructor(private readonly patients: PatientsService) {}

  @Post()
  async create(@Body(patientBody) input: PatientInput) {
    return { message: PATIENT_MESSAGES.M1, patient: await this.patients.create(input) };
  }

  @Get()
  list(@Query(new ZodValidationPipe(patientListQuerySchema)) query: PatientListQuery) {
    return this.patients.list(query);
  }

  @Get(':id')
  get(@Param('id', patientId) id: number) {
    return this.patients.get(id);
  }

  @Put(':id')
  async update(@Param('id', patientId) id: number, @Body(patientBody) input: PatientInput) {
    return { message: PATIENT_MESSAGES.M12, patient: await this.patients.update(id, input) };
  }

  @Delete(':id')
  async remove(
    @Param('id', patientId) id: number,
    @Query(new ZodValidationPipe(deletePatientQuerySchema)) query: DeletePatientQuery,
  ) {
    await this.patients.remove(id, query.createdByMistake);
    return { message: PATIENT_MESSAGES.M13 };
  }
}
