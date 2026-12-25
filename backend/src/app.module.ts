import { Module } from '@nestjs/common';
import { ClinicContextModule } from './common/clinic-context.module.js';
import { CountriesController } from './countries/countries.controller.js';
import { DoctorsModule } from './doctors/doctors.module.js';
import { PatientsModule } from './patients/patients.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { TreatmentsModule } from './treatments/treatments.module.js';
import { TreatmentPlansModule } from './treatment-plans/treatment-plans.module.js';

@Module({
  imports: [
    PrismaModule,
    ClinicContextModule,
    PatientsModule,
    DoctorsModule,
    TreatmentsModule,
    TreatmentPlansModule,
  ],
  controllers: [CountriesController],
})
export class AppModule {}
