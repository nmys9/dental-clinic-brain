import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiErrorDetail, apiErrors } from '../../core/api-error';
import { NoticeService } from '../../core/notice.service';
import { Doctor, DoctorsApi } from '../doctors/doctors.api';
import { Patient, PatientPage } from '../patients/patients.api';
import { Treatment, TreatmentsApi } from '../treatments/treatments.api';
import { TreatmentPlan, TreatmentPlansApi } from './treatment-plans.api';

function calculatePreviewFinalCost(fullCost: string, discountRaw: string): string {
  const trimmed = discountRaw.trim();
  const discount = trimmed === '' ? 0 : Number(trimmed);
  if (!Number.isInteger(discount) || discount < 0 || discount > 50) return fullCost;
  const [rawInt = '0', rawFrac = ''] = fullCost.split('.');
  const cents = BigInt(rawInt) * 100n + BigInt(rawFrac.padEnd(2, '0').slice(0, 2));
  const finalCents = (cents * BigInt(100 - discount) + 50n) / 100n;
  return `${finalCents / 100n}.${(finalCents % 100n).toString().padStart(2, '0')}`;
}

async function fetchAllPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; totalPages: number }>,
): Promise<T[]> {
  const first = await fetchPage(1);
  if (first.totalPages <= 1) return first.items;
  const rest = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, i) => fetchPage(i + 2)),
  );
  return [first.items, ...rest.map((r) => r.items)].flat();
}

@Component({
  selector: 'app-treatment-plan-form',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  template: `
    <div class="page-head">
      <h1>{{ id() ? 'Edit treatment plan' : 'Create treatment plan' }}</h1>
    </div>

    @if (loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <p><a routerLink="/treatment-plans">Back to treatment plans</a></p>
    } @else if (blockedMessage(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <p><a routerLink="/treatment-plans">Back to treatment plans</a></p>
    } @else if (!ready()) {
      <p>Loading form…</p>
    } @else {
      <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <p class="hint wide">Fields marked * are required.</p>

        @if (existingPlan(); as plan) {
          <div class="field">
            <label>Patient</label>
            <p class="readonly" dir="auto">{{ plan.patientName }}</p>
          </div>
          <div class="field">
            <label>Responsible Doctor</label>
            <p class="readonly" dir="auto">{{ plan.doctorName }}</p>
          </div>
          <div class="field">
            <label>Status</label>
            <p class="readonly">{{ plan.status }}</p>
          </div>
          <div class="field">
            <label>Created At</label>
            <p class="readonly">{{ plan.createdAt | date: 'medium' }}</p>
          </div>
        } @else {
          <div class="field">
            <label for="patientId">Patient *</label>
            <select
              id="patientId"
              formControlName="patientId"
              aria-describedby="patientId-error"
              [attr.aria-invalid]="!!errorFor('patientId')"
            >
              <option value="">Select a patient</option>
              @for (p of patients(); track p.id) {
                <option [value]="p.id">{{ p.fullName }}</option>
              }
            </select>
            <p class="error" id="patientId-error">{{ errorFor('patientId') }}</p>
          </div>

          <div class="field">
            <label for="doctorId">Responsible Doctor *</label>
            <select
              id="doctorId"
              formControlName="doctorId"
              aria-describedby="doctorId-error"
              [attr.aria-invalid]="!!errorFor('doctorId')"
            >
              <option value="">Select a doctor</option>
              @for (d of doctors(); track d.id) {
                <option [value]="d.id">{{ d.name }}</option>
              }
            </select>
            <p class="error" id="doctorId-error">{{ errorFor('doctorId') }}</p>
          </div>
        }

        <div class="field wide">
          <label for="treatmentId">Treatment *</label>
          <select
            id="treatmentId"
            formControlName="treatmentId"
            aria-describedby="treatmentId-error"
            [attr.aria-invalid]="!!errorFor('treatmentId')"
          >
            <option value="">Select a treatment</option>
            @for (t of treatments(); track t.id) {
              <option [value]="t.id">{{ t.name }} (\${{ t.price }})</option>
            }
          </select>
          <p class="error" id="treatmentId-error">{{ errorFor('treatmentId') }}</p>
        </div>

        <div class="field">
          <label>Full Cost (USD)</label>
          <p class="readonly">{{ previewFullCost() ? '$' + previewFullCost() : '—' }}</p>
        </div>

        <div class="field">
          <label for="discountPercent">Discount (%)</label>
          <input
            id="discountPercent"
            formControlName="discountPercent"
            type="text"
            inputmode="numeric"
            dir="ltr"
            autocomplete="off"
            aria-describedby="discount-hint discountPercent-error"
            [attr.aria-invalid]="!!errorFor('discountPercent')"
          />
          <p class="hint" id="discount-hint">Whole number from 0 to 50. Blank defaults to 0%.</p>
          <p class="error" id="discountPercent-error">{{ errorFor('discountPercent') }}</p>
        </div>

        <div class="field wide">
          <label>Final Cost (USD)</label>
          <p class="readonly">{{ previewFinalCost() ? '$' + previewFinalCost() : '—' }}</p>
        </div>

        <div class="field wide">
          <label for="description">Description</label>
          <textarea
            id="description"
            formControlName="description"
            rows="4"
            dir="auto"
            aria-describedby="description-hint description-error"
            [attr.aria-invalid]="!!errorFor('description')"
          ></textarea>
          <p class="hint" id="description-hint">Optional, up to 1,000 characters.</p>
          <p class="error" id="description-error">{{ errorFor('description') }}</p>
        </div>

        @if (formError(); as message) {
          <p class="error wide" role="alert">{{ message }}</p>
        }

        <div class="actions wide">
          <button type="submit" class="button" [disabled]="saving()">
            {{ id() ? 'Save changes' : 'Create treatment plan' }}
          </button>
          <a
            class="button quiet"
            [routerLink]="id() ? ['/treatment-plans', id()] : ['/treatment-plans']"
          >
            Cancel
          </a>
        </div>
      </form>
    }
  `,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; padding: 1.5rem; max-width: 46rem; }
    .wide { grid-column: 1 / -1; }
    .field { display: grid; gap: 0.375rem; align-content: start; min-width: 0; }
    .field > label { font-weight: 600; }
    .readonly { margin: 0; padding: 0.5rem 0; color: var(--ink); font-weight: 500; }
    textarea { resize: vertical; }
    .hint { margin: 0; color: var(--muted); }
    .error:empty { display: none; }
    @media (max-width: 40rem) { form { grid-template-columns: 1fr; padding: 1.125rem; } }
  `,
})
export class TreatmentPlanForm {
  readonly id = input<string>();

  private readonly api = inject(TreatmentPlansApi);
  private readonly http = inject(HttpClient);
  private readonly doctorsApi = inject(DoctorsApi);
  private readonly treatmentsApi = inject(TreatmentsApi);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    patientId: '',
    doctorId: '',
    treatmentId: '',
    discountPercent: '',
    description: '',
  });

  protected readonly patients = signal<Patient[]>([]);
  protected readonly doctors = signal<Doctor[]>([]);
  protected readonly treatments = signal<Treatment[]>([]);
  protected readonly existingPlan = signal<TreatmentPlan | null>(null);
  protected readonly ready = signal(false);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly blockedMessage = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string>>({});
  protected readonly formError = signal<string | null>(null);

  private readonly selectedTreatmentId = signal('');
  private readonly discountValue = signal('');

  protected readonly previewFullCost = computed(() => {
    const tId = this.selectedTreatmentId();
    const t = this.treatments().find((item) => String(item.id) === tId);
    if (t) return t.price;
    const plan = this.existingPlan();
    if (plan && String(plan.treatmentId) === tId) return plan.fullCost;
    return '';
  });

  protected readonly previewFinalCost = computed(() => {
    const full = this.previewFullCost();
    if (!full) return '';
    return calculatePreviewFinalCost(full, this.discountValue());
  });

  constructor() {
    this.form.controls.treatmentId.valueChanges.subscribe((val) => this.selectedTreatmentId.set(val));
    this.form.controls.discountPercent.valueChanges.subscribe((val) => this.discountValue.set(val));

    effect(() => {
      const id = this.id();
      this.ready.set(false);
      this.loadError.set(null);
      this.blockedMessage.set(null);
      this.existingPlan.set(null);
      this.fieldErrors.set({});
      this.formError.set(null);

      if (id) {
        this.loadEdit(id);
      } else {
        this.loadCreate();
      }
    });
  }

  private async loadCreate(): Promise<void> {
    try {
      const [patients, doctorsRes, treatments] = await Promise.all([
        fetchAllPages((page) =>
          firstValueFrom(this.http.get<PatientPage>('/api/patients', { params: { page } })),
        ),
        firstValueFrom(this.doctorsApi.list()),
        fetchAllPages((page) => firstValueFrom(this.treatmentsApi.list(page))),
      ]);
      const doctors = doctorsRes.items;
      this.patients.set(patients);
      this.doctors.set(doctors);
      this.treatments.set(treatments);

      if (patients.length === 0) {
        this.blockedMessage.set(
          'No patients have been added to this clinic yet. Please add a patient before creating a treatment plan.',
        );
        return;
      }
      if (doctors.length === 0) {
        this.blockedMessage.set(
          'No doctors have been added to this clinic yet. Please add a doctor before creating a treatment plan.',
        );
        return;
      }
      if (treatments.length === 0) {
        this.blockedMessage.set(
          'No treatments have been added to this clinic yet. Please add a treatment before creating a treatment plan.',
        );
        return;
      }

      this.form.reset({
        patientId: '',
        doctorId: '',
        treatmentId: '',
        discountPercent: '',
        description: '',
      });
      this.selectedTreatmentId.set('');
      this.discountValue.set('');
      this.ready.set(true);
    } catch (err) {
      this.loadError.set(apiErrors(err)[0].message);
    }
  }

  private async loadEdit(id: string): Promise<void> {
    try {
      const [plan, treatments] = await Promise.all([
        firstValueFrom(this.api.get(id)),
        fetchAllPages((page) => firstValueFrom(this.treatmentsApi.list(page))),
      ]);

      if (plan.status === 'Cancelled') {
        this.blockedMessage.set(
          'This treatment plan is Cancelled and cannot be edited. Please reactivate it to Active before making changes.',
        );
        return;
      }
      if (plan.status === 'Completed') {
        this.blockedMessage.set('This treatment plan is Completed and cannot be edited.');
        return;
      }

      this.existingPlan.set(plan);
      this.treatments.set(treatments);
      const tId = String(plan.treatmentId);
      const discount = String(plan.discountPercent);
      this.form.reset({
        patientId: String(plan.patientId),
        doctorId: String(plan.doctorId),
        treatmentId: tId,
        discountPercent: discount,
        description: plan.description ?? '',
      });
      this.selectedTreatmentId.set(tId);
      this.discountValue.set(discount);
      this.ready.set(true);
    } catch (err) {
      this.loadError.set(apiErrors(err)[0].message);
    }
  }

  protected errorFor(field: string): string {
    return this.fieldErrors()[field] ?? '';
  }

  protected save(): void {
    this.saving.set(true);
    this.fieldErrors.set({});
    this.formError.set(null);

    const id = this.id();
    const raw = this.form.getRawValue();
    const request = id
      ? this.api.update(id, {
          treatmentId: raw.treatmentId,
          description: raw.description,
          discountPercent: raw.discountPercent,
        })
      : this.api.create({
          patientId: raw.patientId,
          doctorId: raw.doctorId,
          treatmentId: raw.treatmentId,
          description: raw.description,
          discountPercent: raw.discountPercent,
        });

    request.subscribe({
      next: ({ message, treatmentPlan }) => {
        this.saving.set(false);
        this.notice.show(message);
        this.router.navigate(['/treatment-plans', treatmentPlan.id]);
      },
      error: (err) => {
        this.saving.set(false);
        const errors = apiErrors(err);
        this.applyErrors(errors);
      },
    });
  }

  private applyErrors(errors: ApiErrorDetail[]): void {
    const byField: Record<string, string> = {};
    const general: string[] = [];
    for (const err of errors) {
      if (err.field) {
        byField[err.field] = err.message;
      } else {
        general.push(err.message);
      }
    }
    this.fieldErrors.set(byField);
    this.formError.set(general.length ? general.join(' ') : null);

    const firstField = Object.keys(byField)[0];
    if (firstField) {
      this.host.nativeElement.querySelector<HTMLElement>(`#${firstField}`)?.focus();
    }
  }
}
