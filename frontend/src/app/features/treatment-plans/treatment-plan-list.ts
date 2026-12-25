import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { TreatmentPlanPage } from './treatment-plans.api';

@Component({
  selector: 'app-treatment-plan-list',
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <h1>Treatment Plans</h1>
      <a class="button" routerLink="/treatment-plans/new">Create treatment plan</a>
    </div>

    @if (plans.error(); as error) {
      <p class="error" role="alert">{{ errorText(error) }}</p>
      <button type="button" class="button quiet" (click)="plans.reload()">Try again</button>
    } @else if (current(); as result) {
      @if (result.items.length) {
        <div class="panel table">
          <table>
            <thead>
              <tr>
                <th scope="col">Patient</th>
                <th scope="col">Responsible Doctor</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (plan of result.items; track plan.id) {
                <tr>
                  <td dir="auto">{{ plan.patientName }}</td>
                  <td dir="auto">{{ plan.doctorName }}</td>
                  <td>{{ plan.status }}</td>
                  <td><a [routerLink]="['/treatment-plans', plan.id]">View details</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (result.total) {
        <p>There are no treatment plans on this page.</p>
      } @else {
        <p>No treatment plans have been added to this clinic yet.</p>
      }

      @if (result.totalPages > 1) {
        <nav class="pages" aria-label="Pages">
          <button
            type="button"
            class="button quiet"
            [disabled]="pageNumber() <= 1"
            (click)="open(pageNumber() - 1)"
          >
            Previous
          </button>
          <span>Page {{ pageNumber() }} of {{ result.totalPages }}</span>
          <button
            type="button"
            class="button quiet"
            [disabled]="pageNumber() >= result.totalPages"
            (click)="open(pageNumber() + 1)"
          >
            Next
          </button>
        </nav>
      }
    } @else {
      <p>Loading treatment plans…</p>
    }
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th { text-align: start; font-weight: 600; color: var(--muted); }
    th, td { padding: 0.875rem 1.25rem; }
    tbody tr { border-top: 1px solid var(--line); }
    tbody a { color: var(--accent); font-weight: 600; text-decoration: none; }
    tbody a:hover { text-decoration: underline; }
    .pages { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.25rem; }
    @media (max-width: 40rem) {
      .table { overflow-x: auto; }
      th, td { padding: 0.75rem 1rem; white-space: nowrap; }
    }
  `,
})
export class TreatmentPlanList {
  readonly page = input<string>();

  private readonly router = inject(Router);

  protected readonly pageNumber = computed(() => Math.max(1, Math.floor(Number(this.page())) || 1));

  protected readonly plans = httpResource<TreatmentPlanPage>(() => ({
    url: '/api/treatment-plans',
    params: { page: this.pageNumber() },
  }));

  protected readonly current = linkedSignal<TreatmentPlanPage | undefined, TreatmentPlanPage | undefined>({
    source: () => (this.plans.hasValue() ? this.plans.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected open(page: number): void {
    this.router.navigate(['/treatment-plans'], {
      queryParams: { page: page > 1 ? page : null },
    });
  }

  protected errorText(error: unknown): string {
    return apiErrors(error)[0].message;
  }
}
