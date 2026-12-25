import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import type { Country } from '../patients/patients.api';

export type { Country };

export interface Doctor {
  id: number;
  name: string;
  phoneCountry: string;
  phoneNumber: string;
  specialty: string;
  createdAt: string;
}

export interface DoctorListResponse {
  items: Doctor[];
}

/** Form values are sent as typed; the backend validates and normalizes them. */
export interface DoctorInput {
  name: string;
  phoneCountry: string;
  phoneNumber: string;
  specialty: string;
}

export interface SavedDoctor {
  message: string;
  doctor: Doctor;
}

@Injectable({ providedIn: 'root' })
export class DoctorsApi {
  private readonly http = inject(HttpClient);

  list(): Observable<DoctorListResponse> {
    return this.http.get<DoctorListResponse>('/api/doctors');
  }

  get(id: string): Observable<Doctor> {
    return this.http.get<Doctor>(`/api/doctors/${id}`);
  }

  create(input: DoctorInput): Observable<SavedDoctor> {
    return this.http.post<SavedDoctor>('/api/doctors', input);
  }

  update(id: string, input: DoctorInput): Observable<SavedDoctor> {
    return this.http.put<SavedDoctor>(`/api/doctors/${id}`, input);
  }
}
