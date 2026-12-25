import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { TreatmentPlan, TreatmentPlansApi } from './treatment-plans.api';

@Component({
  selector: 'app-treatment-plan-details',
  imports: [RouterLink, DatePipe],
  template: `
    <p><a routerLink="/treatment-plans">Back to treatment plans</a></p>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    } @else if (plan(); as p) {
      <div class="page-head">
        <h1>Treatment Plan</h1>
        @if (p.status === 'Active') {
          <div class="actions">
            <a class="button" [routerLink]="['/treatment-plans', p.id, 'edit']">Edit</a>
          </div>
        }
      </div>

      <dl class="panel">
        <div><dt>Patient</dt><dd dir="auto">{{ p.patientName }}</dd></div>
        <div><dt>Responsible Doctor</dt><dd dir="auto">{{ p.doctorName }}</dd></div>
        <div><dt>Treatment</dt><dd dir="auto">{{ p.treatmentName }}</dd></div>
        <div>
          <dt>Description</dt>
          <dd dir="auto">{{ p.description || 'No description has been added yet.' }}</dd>
        </div>
        <div><dt>Full Cost</dt><dd>\${{ p.fullCost }}</dd></div>
        <div><dt>Discount (%)</dt><dd>{{ p.discountPercent }}%</dd></div>
        <div><dt>Final Cost</dt><dd>\${{ p.finalCost }}</dd></div>
        <div><dt>Status</dt><dd>{{ p.status }}</dd></div>
        <div><dt>Created At</dt><dd>{{ p.createdAt | date: 'medium' }}</dd></div>
      </dl>
    } @else {
      <p>Loading treatment plan…</p>
    }
  `,
  styles: `
    dl { margin: 0; }
    dl div { display: grid; grid-template-columns: 12rem 1fr; gap: 0.25rem 1rem; padding: 0.875rem 1.25rem; }
    dl div + div { border-top: 1px solid var(--line); }
    dt { color: var(--muted); }
    dd { margin: 0; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 40rem) { dl div { grid-template-columns: 1fr; } }
  `,
})
export class TreatmentPlanDetails {
  readonly id = input.required<string>();

  private readonly api = inject(TreatmentPlansApi);

  protected readonly plan = signal<TreatmentPlan | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      this.plan.set(null);
      this.error.set(null);
      this.api.get(id).subscribe({
        next: (p) => this.plan.set(p),
        error: (err) => this.error.set(apiErrors(err)[0].message),
      });
    });
  }
}
