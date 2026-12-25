import { Component, ElementRef, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiErrorDetail, apiErrors } from '../../core/api-error';
import { NoticeService } from '../../core/notice.service';
import { Treatment, TreatmentsApi } from './treatments.api';

@Component({
  selector: 'app-treatment-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="page-head"><h1>{{ id() ? 'Edit treatment' : 'Add treatment' }}</h1></div>

    @if (loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <p><a routerLink="/treatments">Back to treatments</a></p>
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

        <div class="field wide">
          <label for="description">Description *</label>
          <textarea
            id="description"
            formControlName="description"
            rows="4"
            dir="auto"
            aria-describedby="description-hint description-error"
            [attr.aria-invalid]="!!errorFor('description')"
          ></textarea>
          <p class="hint" id="description-hint">Up to 1,000 characters.</p>
          <p class="error" id="description-error">{{ errorFor('description') }}</p>
        </div>

        <div class="field">
          <label for="price">Price (USD) *</label>
          <input
            id="price"
            formControlName="price"
            type="text"
            inputmode="decimal"
            dir="ltr"
            autocomplete="off"
            aria-describedby="price-hint price-error"
            [attr.aria-invalid]="!!errorFor('price')"
          />
          <p class="hint" id="price-hint">Greater than 0.00 USD, up to two decimal places.</p>
          <p class="error" id="price-error">{{ errorFor('price') }}</p>
        </div>

        @if (formError(); as message) {
          <p class="error wide" role="alert">{{ message }}</p>
        }

        <div class="actions wide">
          <button type="submit" class="button" [disabled]="saving()">
            {{ id() ? 'Save changes' : 'Add treatment' }}
          </button>
          <a class="button quiet" [routerLink]="id() ? ['/treatments', id()] : ['/treatments']">Cancel</a>
        </div>
      </form>
    }
  `,
  styles: `
    form { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem; padding: 1.5rem; max-width: 46rem; }
    .wide { grid-column: 1 / -1; }
    .field { display: grid; gap: 0.375rem; align-content: start; min-width: 0; }
    .field > label { font-weight: 600; }
    textarea { resize: vertical; }
    .hint { margin: 0; color: var(--muted); }
    .error:empty { display: none; }
    @media (max-width: 40rem) { form { grid-template-columns: 1fr; padding: 1.125rem; } }
  `,
})
export class TreatmentForm {
  /** Present when editing. */
  readonly id = input<string>();

  private readonly api = inject(TreatmentsApi);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: '',
    description: '',
    price: '',
  });

  private readonly treatment = signal<Treatment | null>(null);
  private readonly loadErr = signal<string | null>(null);
  private readonly errors = signal<ApiErrorDetail[]>([]);
  protected readonly saving = signal(false);

  protected readonly loadError = computed(() => this.loadErr());
  protected readonly ready = computed(() => !this.id() || this.treatment() !== null);
  /** Errors that belong to the whole form, such as duplicate treatment name. */
  protected readonly formError = computed(() => this.errors().find((e) => !e.field)?.message);

  constructor() {
    effect(() => {
      const id = this.id();
      this.treatment.set(null);
      this.loadErr.set(null);
      if (!id) return;
      this.api.get(id).subscribe({
        next: (treatment) => {
          this.treatment.set(treatment);
          this.form.setValue({
            name: treatment.name,
            description: treatment.description,
            price: treatment.price,
          });
        },
        error: (err) => this.loadErr.set(apiErrors(err)[0].message),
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
      next: ({ message, treatment }) => {
        this.notice.show(message);
        this.router.navigate(['/treatments', treatment.id]);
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
