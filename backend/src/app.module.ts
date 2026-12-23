import { Module } from '@nestjs/common';
import { ClinicContextModule } from './common/clinic-context.module.js';
import { CountriesController } from './countries/countries.controller.js';
import { PatientsModule } from './patients/patients.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [PrismaModule, ClinicContextModule, PatientsModule],
  controllers: [CountriesController],
})
export class AppModule {}
