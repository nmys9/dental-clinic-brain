import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ClinicContext, RequestClinicContext } from './clinic-context.js';
import { DevClinicGuard } from './dev-clinic.guard.js';

@Global()
@Module({
  providers: [
    { provide: APP_GUARD, useClass: DevClinicGuard },
    { provide: ClinicContext, useClass: RequestClinicContext },
  ],
  exports: [ClinicContext],
})
export class ClinicContextModule {}
