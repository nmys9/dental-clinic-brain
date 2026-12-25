import { httpResource } from '@angular/common/http';
import { Component, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiErrorDetail, apiErrors } from '../../core/api-error';
import { NoticeService } from '../../core/notice.service';
import { Country, Doctor, DoctorsApi } from './doctors.api';

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

function countryName(code: string): string {
  return code === 'PS' ? 'Palestine' : (regionNames.of(code) ?? code);
}

@Component({
  selector: 'app-doctor-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head"><h1>{{ id() ? 'Edit doctor' : 'Add doctor' }}</h1></div>

    @if (loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <p><a routerLink="/doctors">Back to doctors</a></p>
    } @else if (!ready()) {
      <p>Loading form…</p>
    } @else {
      <form class="panel" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <p class="hint wide">Fields marked * are required.</p>

        <div class="field wide">
          <label for="name">Name *</label>
          <input
            id="name"
            formControlName="name"
            dir="auto"
            autocomplete="off"
            aria-describedby="name-error"
            [attr.aria-invalid]="!!errorFor('name')"
          />
          <p class="error" id="name-error">{{ errorFor('name') }}</p>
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
          <label for="phoneNumber">Phone *</label>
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

        <div class="field wide">
          <label for="specialty">Specialty *</label>
          <input
            id="specialty"
            formControlName="specialty"
            dir="auto"
            autocomplete="off"
            aria-describedby="specialty-error"
            [attr.aria-invalid]="!!errorFor('specialty')"
          />
          <p class="error" id="specialty-error">{{ errorFor('specialty') }}</p>
        </div>

        @if (formError(); as message) {
          <p class="error wide" role="alert">{{ message }}</p>
        }

        <div class="actions wide">
          <button type="submit" class="button" [disabled]="saving()">
            {{ id() ? 'Save changes' : 'Add doctor' }}
          </button>
          <a class="button quiet" [routerLink]="id() ? ['/doctors', id()] : ['/doctors']">Cancel</a>
        </div>
      </form>
    }
  `,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; padding: 1.5rem; max-width: 46rem; }
    .wide { grid-column: 1 / -1; }
    .field { display: grid; gap: 0.375rem; align-content: start; min-width: 0; }
    .field > label { font-weight: 600; }
    .hint { margin: 0; color: var(--muted); }
    .error:empty { display: none; }
    @media (max-width: 40rem) { form { grid-template-columns: 1fr; padding: 1.125rem; } }
  `,
})
export class DoctorForm {
  /** Present when editing. */
  readonly id = input<string>();

  private readonly api = inject(DoctorsApi);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: '',
    phoneCountry: '',
    phoneNumber: '',
    specialty: '',
  });

  private readonly countryList = httpResource<Country[]>(() => '/api/countries');
  private readonly doctor = signal<Doctor | null>(null);
  private readonly doctorError = signal<string | null>(null);
  private readonly errors = signal<ApiErrorDetail[]>([]);
  protected readonly saving = signal(false);

  protected readonly countries = computed(() =>
    (this.countryList.hasValue() ? this.countryList.value() : [])
      .map((country) => ({ ...country, name: countryName(country.code) }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
  protected readonly loadError = computed(() => {
    if (this.doctorError()) return this.doctorError();
    const error = this.countryList.error();
    return error ? apiErrors(error)[0].message : null;
  });
  protected readonly ready = computed(
    () => this.countryList.hasValue() && (!this.id() || this.doctor() !== null),
  );
  /** Errors that belong to the whole form, such as duplicate doctor name. */
  protected readonly formError = computed(() => this.errors().find((e) => !e.field)?.message);

  constructor() {
    effect(() => {
      const id = this.id();
      this.doctor.set(null);
      this.doctorError.set(null);
      if (!id) return;
      this.api.get(id).subscribe({
        next: (doctor) => {
          this.doctor.set(doctor);
          this.form.setValue({
            name: doctor.name,
            phoneCountry: doctor.phoneCountry,
            phoneNumber: doctor.phoneNumber,
            specialty: doctor.specialty,
          });
        },
        error: (err) => this.doctorError.set(apiErrors(err)[0].message),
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
      next: ({ message, doctor }) => {
        this.notice.show(message);
        this.router.navigate(['/doctors', doctor.id]);
      },
      error: (error) => {
        this.saving.set(false);
        this.errors.set(apiErrors(error));
        setTimeout(() => this.focusFirstError());
      },
    });
  }

  private focusFirstError(): void {
    this.host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }
}
