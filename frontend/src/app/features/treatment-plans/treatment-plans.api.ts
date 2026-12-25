import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export type TreatmentPlanStatus = 'Active' | 'Completed' | 'Cancelled';

export interface TreatmentPlan {
  id: number;
  patientId: number;
  patientName: string;
  doctorId: number;
  doctorName: string;
  treatmentId: number;
  treatmentName: string;
  description: string | null;
  fullCost: string;
  discountPercent: number;
  finalCost: string;
  status: TreatmentPlanStatus;
  createdAt: string;
}

export interface TreatmentPlanListItem {
  id: number;
  patientName: string;
  doctorName: string;
  status: TreatmentPlanStatus;
  createdAt: string;
}

export interface TreatmentPlanPage {
  items: TreatmentPlanListItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CreateTreatmentPlanInput {
  patientId: string;
  doctorId: string;
  treatmentId: string;
  description: string;
  discountPercent: string;
}

export interface UpdateTreatmentPlanInput {
  treatmentId: string;
  description: string;
  discountPercent: string;
}

export interface SavedTreatmentPlan {
  message: string;
  treatmentPlan: TreatmentPlan;
}

@Injectable({ providedIn: 'root' })
export class TreatmentPlansApi {
  private readonly http = inject(HttpClient);

  list(page = 1): Observable<TreatmentPlanPage> {
    return this.http.get<TreatmentPlanPage>('/api/treatment-plans', { params: { page } });
  }

  get(id: string): Observable<TreatmentPlan> {
    return this.http.get<TreatmentPlan>(`/api/treatment-plans/${id}`);
  }

  create(input: CreateTreatmentPlanInput): Observable<SavedTreatmentPlan> {
    return this.http.post<SavedTreatmentPlan>('/api/treatment-plans', input);
  }

  update(id: string, input: UpdateTreatmentPlanInput): Observable<SavedTreatmentPlan> {
    return this.http.put<SavedTreatmentPlan>(`/api/treatment-plans/${id}`, input);
  }
}
