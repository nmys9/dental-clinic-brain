import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  type PipeTransform,
  Post,
  Put,
} from '@nestjs/common';
import { ApiError } from '../common/api-error.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { DOCTOR_MESSAGES } from './doctor.messages.js';
import { type DoctorInput, doctorInputSchema } from './doctor.schemas.js';
import { DoctorsService } from './doctors.service.js';

const doctorBody = new ZodValidationPipe(doctorInputSchema, DOCTOR_MESSAGES);

const doctorId: PipeTransform<string, number> = {
  transform(value) {
    const id = /^\d+$/.test(value) ? Number(value) : 0;
    if (id < 1 || id > 2_147_483_647) {
      throw new ApiError(HttpStatus.NOT_FOUND, {
        code: 'M55',
        message: DOCTOR_MESSAGES.M55,
      });
    }
    return id;
  },
};

@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctors: DoctorsService) {}

  @Post()
  async create(@Body(doctorBody) input: DoctorInput) {
    return { message: DOCTOR_MESSAGES.M48, doctor: await this.doctors.create(input) };
  }

  @Get()
  list() {
    return this.doctors.list();
  }

  @Get(':id')
  get(@Param('id', doctorId) id: number) {
    return this.doctors.get(id);
  }

  @Put(':id')
  async update(@Param('id', doctorId) id: number, @Body(doctorBody) input: DoctorInput) {
    return { message: DOCTOR_MESSAGES.M53, doctor: await this.doctors.update(id, input) };
  }
}
