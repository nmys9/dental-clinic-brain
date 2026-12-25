import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { Treatment, TreatmentsApi } from './treatments.api';

@Component({
  selector: 'app-treatment-details',
  imports: [RouterLink],
  template: `
    <p><a routerLink="/treatments">Back to treatments</a></p>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    } @else if (treatment(); as t) {
      <div class="page-head">
        <h1><bdi>{{ t.name }}</bdi></h1>
        <div class="actions">
          <a class="button" [routerLink]="['/treatments', t.id, 'edit']">Edit</a>
        </div>
      </div>

      <dl class="panel">
        <div><dt>Name</dt><dd dir="auto">{{ t.name }}</dd></div>
        <div><dt>Description</dt><dd dir="auto">{{ t.description }}</dd></div>
        <div><dt>Price</dt><dd>\${{ t.price }}</dd></div>
      </dl>
    } @else {
      <p>Loading treatment…</p>
    }
  `,
  styles: `
    dl { margin: 0; }
    dl div { display: grid; grid-template-columns: 11rem 1fr; gap: 0.25rem 1rem; padding: 0.875rem 1.25rem; }
    dl div + div { border-top: 1px solid var(--line); }
    dt { color: var(--muted); }
    dd { margin: 0; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 40rem) { dl div { grid-template-columns: 1fr; } }
  `,
})
export class TreatmentDetails {
  readonly id = input.required<string>();

  private readonly api = inject(TreatmentsApi);

  protected readonly treatment = signal<Treatment | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      this.treatment.set(null);
      this.error.set(null);
      this.api.get(id).subscribe({
        next: (t) => this.treatment.set(t),
        error: (err) => this.error.set(apiErrors(err)[0].message),
      });
    });
  }
}
