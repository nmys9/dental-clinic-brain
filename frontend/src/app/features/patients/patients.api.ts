import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type Gender = 'Male' | 'Female';

export interface Patient {
  id: number;
  fullName: string;
  phoneCountry: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: Gender;
  address: string | null;
  medicalNotes: string | null;
  createdAt: string;
}

export interface PatientPage {
  items: Patient[];
  page: number;
  total: number;
  totalPages: number;
}

/** Form values are sent as typed; the backend validates and normalizes them. */
export interface PatientInput {
  fullName: string;
  phoneCountry: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  medicalNotes: string;
}

export interface Country {
  code: string;
  callingCode: string;
}

export interface SavedPatient {
  message: string;
  patient: Patient;
}

@Injectable({ providedIn: 'root' })
export class PatientsApi {
  private readonly http = inject(HttpClient);

  create(input: PatientInput): Observable<SavedPatient> {
    return this.http.post<SavedPatient>('/api/patients', input);
  }

  update(id: string, input: PatientInput): Observable<SavedPatient> {
    return this.http.put<SavedPatient>(`/api/patients/${id}`, input);
  }

  deleteCreatedByMistake(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/patients/${id}`, {
      params: { createdByMistake: true },
    });
  }
}
