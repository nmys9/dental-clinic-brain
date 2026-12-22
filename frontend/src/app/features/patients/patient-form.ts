import { httpResource } from '@angular/common/http';
import { Component, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiErrorDetail, apiErrors } from '../../core/api-error';
import { NoticeService } from '../../core/notice.service';
import { Country, Patient, PatientsApi } from './patients.api';

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

function countryName(code: string): string {
  return code === 'PS' ? 'Palestine' : (regionNames.of(code) ?? code);
}

@Component({
  selector: 'app-patient-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head"><h1>{{ id() ? 'Edit patient' : 'Add patient' }}</h1></div>

    @if (loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <p><a routerLink="/patients">Back to patients</a></p>
    } @else if (!ready()) {
      <p>Loading form…</p>
    } @else {
      <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <p class="hint wide">Fields marked * are required.</p>

        <div class="field wide">
          <label for="fullName">Full Name *</label>
          <input
            id="fullName"
            formControlName="fullName"
            dir="auto"
            autocomplete="off"
            aria-describedby="fullName-hint fullName-error"
            [attr.aria-invalid]="!!errorFor('fullName')"
          />
          <p class="hint" id="fullName-hint">First name and family name, in Arabic or English letters.</p>
          <p class="error" id="fullName-error">{{ errorFor('fullName') }}</p>
        </div>

        <div class="field">
          <label for="phoneCountry">Country *</label>
          <select id="phoneCountry" formControlName="phoneCountry" [attr.aria-invalid]="!!errorFor('phoneNumber')">
            <option value="">Select a country</option>
            @for (country of countries(); track country.code) {
              <option [value]="country.code">{{ country.name }} ({{ country.callingCode }})</option>
            }
          </select>
        </div>

        <div class="field">
          <label for="phoneNumber">Phone Number *</label>
          <input
            id="phoneNumber"
            formControlName="phoneNumber"
            type="tel"
            dir="ltr"
            autocomplete="off"
            aria-describedby="phoneNumber-hint phoneNumber-error"
            [attr.aria-invalid]="!!errorFor('phoneNumber')"
          />
          <p class="hint" id="phoneNumber-hint">Digits only, without spaces or hyphens.</p>
          <p class="error" id="phoneNumber-error">{{ errorFor('phoneNumber') }}</p>
        </div>

        <div class="field">
          <label for="dateOfBirth">Date of Birth *</label>
          <input
            id="dateOfBirth"
            formControlName="dateOfBirth"
            type="date"
            aria-describedby="dateOfBirth-error"
            [attr.aria-invalid]="!!errorFor('dateOfBirth')"
          />
          <p class="error" id="dateOfBirth-error">{{ errorFor('dateOfBirth') }}</p>
        </div>

        <fieldset class="field" aria-describedby="gender-error">
          <legend>Gender *</legend>
          <div class="choices">
            <label><input type="radio" formControlName="gender" value="Male" /> Male</label>
            <label><input type="radio" formControlName="gender" value="Female" /> Female</label>
          </div>
          <p class="error" id="gender-error">{{ errorFor('gender') }}</p>
        </fieldset>

        <div class="field wide">
          <label for="address">Address</label>
          <input id="address" formControlName="address" dir="auto" autocomplete="off" />
        </div>

        <div class="field wide">
          <label for="medicalNotes">Medical Notes</label>
          <textarea id="medicalNotes" formControlName="medicalNotes" dir="auto" rows="4"></textarea>
        </div>

        @if (formError(); as message) {
          <p class="error wide" role="alert">{{ message }}</p>
        }

        <div class="actions wide">
          <button type="submit" class="button" [disabled]="saving()">
            {{ id() ? 'Save changes' : 'Add patient' }}
          </button>
          <a class="button quiet" [routerLink]="id() ? ['/patients', id()] : ['/patients']">Cancel</a>
        </div>
      </form>
    }
  `,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; padding: 1.5rem; max-width: 46rem; }
    .wide { grid-column: 1 / -1; }
    .field { display: grid; gap: 0.375rem; align-content: start; min-width: 0; }
    fieldset { border: 0; margin: 0; padding: 0; }
    legend { padding: 0; margin-bottom: 0.375rem; }
    .field > label, legend { font-weight: 600; }
    .choices { display: flex; gap: 1.5rem; min-height: 2.75rem; align-items: center; }
    .choices label { display: flex; gap: 0.5rem; align-items: center; }
    .hint { margin: 0; color: var(--muted); }
    .error:empty { display: none; }
    @media (max-width: 40rem) { form { grid-template-columns: 1fr; padding: 1.125rem; } }
  `,
})
export class PatientForm {
  /** Present when editing. */
  readonly id = input<string>();

  private readonly api = inject(PatientsApi);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: '',
    phoneCountry: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    address: '',
    medicalNotes: '',
  });

  private readonly countryList = httpResource<Country[]>(() => '/api/countries');
  private readonly patient = httpResource<Patient>(() =>
    this.id() ? `/api/patients/${this.id()}` : undefined,
  );
  private readonly errors = signal<ApiErrorDetail[]>([]);
  protected readonly saving = signal(false);

  protected readonly countries = computed(() =>
    (this.countryList.hasValue() ? this.countryList.value() : [])
      .map((country) => ({ ...country, name: countryName(country.code) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  protected readonly loadError = computed(() => {
    const error = this.patient.error() ?? this.countryList.error();
    return error ? apiErrors(error)[0].message : null;
  });
  protected readonly ready = computed(
    () => this.countryList.hasValue() && (!this.id() || this.patient.hasValue()),
  );
  /** Errors that belong to the whole form, such as a duplicate patient. */
  protected readonly formError = computed(() => this.errors().find((e) => !e.field)?.message);

  constructor() {
    effect(() => {
      if (!this.patient.hasValue()) return;
      const patient = this.patient.value();
      this.form.setValue({
        fullName: patient.fullName,
        phoneCountry: patient.phoneCountry,
        phoneNumber: patient.phoneNumber,
        dateOfBirth: patient.dateOfBirth,
        gender: patient.gender,
        address: patient.address ?? '',
        medicalNotes: patient.medicalNotes ?? '',
      });
    });
  }

  protected errorFor(field: string): string {
    return this.errors().find((e) => e.field === field)?.message ?? '';
  }

  /** The backend validates. On failure the form stays open with everything that was typed. */
  protected save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.errors.set([]);
    const id = this.id();
    const input = this.form.getRawValue();
    (id ? this.api.update(id, input) : this.api.create(input)).subscribe({
      next: ({ message, patient }) => {
        this.notice.show(message);
        this.router.navigate(['/patients', patient.id]);
      },
      error: (error) => {
        this.saving.set(false);
        this.errors.set(apiErrors(error));
        setTimeout(() => this.focusFirstError());
      },
    });
  }

  private focusFirstError(): void {
    const form = this.host.nativeElement;
    const target = form.querySelector<HTMLElement>('[aria-invalid="true"]');
    (target ?? (this.errorFor('gender') ? form.querySelector<HTMLElement>('[type="radio"]') : null))?.focus();
  }
}
