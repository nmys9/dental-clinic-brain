import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { Doctor, DoctorsApi } from './doctors.api';

@Component({
  selector: 'app-doctor-details',
  imports: [DatePipe, RouterLink],
  template: `
    <p><a routerLink="/doctors">Back to doctors</a></p>

    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    } @else if (doctor(); as d) {
      <div class="page-head">
        <h1><bdi>{{ d.name }}</bdi></h1>
        <div class="actions">
          <a class="button" [routerLink]="['/doctors', d.id, 'edit']">Edit</a>
        </div>
      </div>

      <dl class="panel">
        <div><dt>Name</dt><dd dir="auto">{{ d.name }}</dd></div>
        <div><dt>Phone</dt><dd>{{ d.phoneNumber }}</dd></div>
        <div><dt>Specialty</dt><dd dir="auto">{{ d.specialty }}</dd></div>
        <div><dt>Created At</dt><dd>{{ d.createdAt | date: 'yyyy-MM-dd HH:mm' }}</dd></div>
      </dl>
    } @else {
      <p>Loading doctor…</p>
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
export class DoctorDetails {
  readonly id = input.required<string>();

  private readonly api = inject(DoctorsApi);

  protected readonly doctor = signal<Doctor | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      this.doctor.set(null);
      this.error.set(null);
      this.api.get(id).subscribe({
        next: (d) => this.doctor.set(d),
        error: (err) => this.error.set(apiErrors(err)[0].message),
      });
    });
  }
}
