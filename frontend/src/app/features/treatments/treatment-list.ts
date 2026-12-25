import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { TreatmentPage } from './treatments.api';

@Component({
  selector: 'app-treatment-list',
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <h1>Treatments</h1>
      <a class="button" routerLink="/treatments/new">Add treatment</a>
    </div>

    @if (treatments.error(); as error) {
      <p class="error" role="alert">{{ errorText(error) }}</p>
      <button type="button" class="button quiet" (click)="treatments.reload()">Try again</button>
    } @else if (current(); as result) {
      @if (result.items.length) {
        <div class="panel table">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Price (USD)</th>
              </tr>
            </thead>
            <tbody>
              @for (treatment of result.items; track treatment.id) {
                <tr>
                  <td><a [routerLink]="['/treatments', treatment.id]"><bdi>{{ treatment.name }}</bdi></a></td>
                  <td>\${{ treatment.price }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (result.total) {
        <p>There are no predefined treatments on this page.</p>
      } @else {
        <p>No predefined treatments have been added to this clinic yet.</p>
      }

      @if (result.totalPages > 1) {
        <nav class="pages" aria-label="Pages">
          <button type="button" class="button quiet" [disabled]="pageNumber() <= 1" (click)="open(pageNumber() - 1)">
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
      <p>Loading treatments…</p>
    }
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th { text-align: start; font-weight: 600; color: var(--muted); }
    th, td { padding: 0.875rem 1.25rem; }
    tbody tr { border-top: 1px solid var(--line); }
    tbody a { color: var(--ink); font-weight: 600; text-decoration: none; }
    tbody a:hover { color: var(--accent); text-decoration: underline; }
    .pages { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.25rem; }
    @media (max-width: 40rem) {
      .table { overflow-x: auto; }
      th, td { padding: 0.75rem 1rem; white-space: nowrap; }
    }
  `,
})
export class TreatmentList {
  /** Bound from the URL, so Back returns to the same page. */
  readonly page = input<string>();

  private readonly router = inject(Router);

  protected readonly pageNumber = computed(() => Math.max(1, Math.floor(Number(this.page())) || 1));

  protected readonly treatments = httpResource<TreatmentPage>(() => ({
    url: '/api/treatments',
    params: { page: this.pageNumber() },
  }));

  /** Keeps the last results on screen while new ones load. */
  protected readonly current = linkedSignal<TreatmentPage | undefined, TreatmentPage | undefined>({
    source: () => (this.treatments.hasValue() ? this.treatments.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected open(page: number): void {
    this.router.navigate(['/treatments'], {
      queryParams: { page: page > 1 ? page : null },
      queryParamsHandling: 'merge',
    });
  }

  protected errorText(error: unknown): string {
    return apiErrors(error)[0].message;
  }
}
