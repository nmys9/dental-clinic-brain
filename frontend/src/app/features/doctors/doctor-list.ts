import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { Doctor, DoctorsApi } from './doctors.api';

@Component({
  selector: 'app-doctor-list',
  imports: [RouterLink],
  template: `
    <div class="page-head">
      <h1>Doctors</h1>
      <a class="button" routerLink="/doctors/new">Add doctor</a>
    </div>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
      <button type="button" class="button quiet" (click)="load()">Try again</button>
    } @else if (doctors(); as items) {
      @if (items.length) {
        <div class="panel table">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Phone</th>
                <th scope="col">Specialty</th>
              </tr>
            </thead>
            <tbody>
              @for (doctor of items; track doctor.id) {
                <tr>
                  <td><a [routerLink]="['/doctors', doctor.id]"><bdi>{{ doctor.name }}</bdi></a></td>
                  <td>{{ doctor.phoneNumber }}</td>
                  <td><bdi>{{ doctor.specialty }}</bdi></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <p>No doctors have been added to this clinic yet.</p>
      }
    } @else {
      <p>Loading doctors…</p>
    }
  `,
  styles: `
    table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
    th { text-align: start; font-weight: 600; color: var(--muted); }
    th, td { padding: 0.875rem 1.25rem; }
    tbody tr { border-top: 1px solid var(--line); }
    tbody a { color: var(--ink); font-weight: 600; text-decoration: none; }
    tbody a:hover { color: var(--accent); text-decoration: underline; }
    @media (max-width: 40rem) {
      .table { overflow-x: auto; }
      th, td { padding: 0.75rem 1rem; white-space: nowrap; }
    }
  `,
})
export class DoctorList {
  private readonly api = inject(DoctorsApi);

  protected readonly doctors = signal<Doctor[] | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set(null);
    this.doctors.set(null);
    this.api.list().subscribe({
      next: ({ items }) => this.doctors.set(items),
      error: (err) => this.error.set(apiErrors(err)[0].message),
    });
  }
}
