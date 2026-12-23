import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { PatientPage } from './patients.api';

@Component({
  selector: 'app-patient-list',
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <h1>Patients</h1>
      <a class="button" routerLink="/patients/new">Add patient</a>
    </div>

    <label class="search">
      <span>Search by name or phone number</span>
      <input #box type="search" dir="auto" autocomplete="off" [value]="q() ?? ''" (input)="search(box.value)" />
    </label>

    @if (patients.error(); as error) {
      <p class="error" role="alert">{{ errorText(error) }}</p>
      <button type="button" class="button quiet" (click)="patients.reload()">Try again</button>
    } @else if (current(); as result) {
      @if (result.items.length) {
        <div class="panel table">
          <table>
            <thead>
              <tr>
                <th scope="col">Full Name</th>
                <th scope="col">Phone Number</th>
                <th scope="col">Date of Birth</th>
                <th scope="col">Gender</th>
              </tr>
            </thead>
            <tbody>
              @for (patient of result.items; track patient.id) {
                <tr>
                  <td><a [routerLink]="['/patients', patient.id]"><bdi>{{ patient.fullName }}</bdi></a></td>
                  <td>{{ patient.phoneNumber }}</td>
                  <td>{{ patient.dateOfBirth }}</td>
                  <td>{{ patient.gender }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else if (q()) {
        <p>No patients match “<bdi>{{ q() }}</bdi>”.</p>
      } @else if (result.total) {
        <p>There are no patients on this page.</p>
      } @else {
        <p>No patients have been added to this clinic yet.</p>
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
      <p>Loading patients…</p>
    }
  `,
  styles: `
    .search { display: grid; gap: 0.375rem; max-width: 26rem; margin-bottom: 1.5rem; }
    .search span { color: var(--muted); }
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th { text-align: start; font-weight: 600; color: var(--muted); }
    th, td { padding: 0.8125rem 1.125rem; }
    tbody tr { border-top: 1px solid var(--line); }
    td a { font-weight: 600; overflow-wrap: anywhere; }
    .pages { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.25rem; }
    @media (max-width: 40rem) {
      thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      table, tbody { display: block; }
      tbody tr { display: grid; grid-template-columns: 1fr auto; gap: 0.25rem 1rem; padding: 0.875rem 1.125rem; }
      tbody tr:first-child { border-top: 0; }
      td { padding: 0; }
      td:nth-child(even) { text-align: end; }
      td:nth-child(n + 3) { color: var(--muted); }
    }
  `,
})
export class PatientList {
  /** Bound from the URL, so Back returns to the same search and page. */
  readonly q = input<string>();
  readonly page = input<string>();

  private readonly router = inject(Router);
  private searchTimer?: ReturnType<typeof setTimeout>;

  protected readonly pageNumber = computed(() => Math.max(1, Math.floor(Number(this.page())) || 1));

  protected readonly patients = httpResource<PatientPage>(() => ({
    url: '/api/patients',
    params: { search: this.q() ?? '', page: this.pageNumber() },
  }));

  /** Keeps the last results on screen while new ones load. */
  protected readonly current = linkedSignal<PatientPage | undefined, PatientPage | undefined>({
    source: () => (this.patients.hasValue() ? this.patients.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected search(term: string): void {
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(
      () => this.navigate({ q: term.trim() || null, page: null }, true),
      250,
    );
  }

  protected open(page: number): void {
    this.navigate({ page: page > 1 ? page : null }, false);
  }

  protected errorText(error: unknown): string {
    return apiErrors(error)[0].message;
  }

  private navigate(queryParams: Record<string, string | number | null>, replaceUrl: boolean): void {
    this.router.navigate(['/patients'], { queryParams, queryParamsHandling: 'merge', replaceUrl });
  }
}
