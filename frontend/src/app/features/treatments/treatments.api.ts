import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface Treatment {
  id: number;
  name: string;
  description: string;
  price: string;
  createdAt: string;
  updatedAt: string;
}

export interface TreatmentPage {
  items: Treatment[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Form values are sent as typed; the backend validates and normalizes them. */
export interface TreatmentInput {
  name: string;
  description: string;
  price: string;
}

export interface SavedTreatment {
  message: string;
  treatment: Treatment;
}

@Injectable({ providedIn: 'root' })
export class TreatmentsApi {
  private readonly http = inject(HttpClient);

  list(page = 1): Observable<TreatmentPage> {
    return this.http.get<TreatmentPage>('/api/treatments', { params: { page } });
  }

  get(id: string): Observable<Treatment> {
    return this.http.get<Treatment>(`/api/treatments/${id}`);
  }

  create(input: TreatmentInput): Observable<SavedTreatment> {
    return this.http.post<SavedTreatment>('/api/treatments', input);
  }

  update(id: string, input: TreatmentInput): Observable<SavedTreatment> {
    return this.http.put<SavedTreatment>(`/api/treatments/${id}`, input);
  }
}
