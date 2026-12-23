import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

/** TEMPORARY: sends the development clinic until clinic login exists. */
export const devClinicInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    environment.devClinicId === null
      ? request
      : request.clone({ setHeaders: { 'X-Clinic-Id': String(environment.devClinicId) } }),
  );
