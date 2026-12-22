import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiErrors } from '../../core/api-error';
import { NoticeService } from '../../core/notice.service';
import { Patient, PatientsApi } from './patients.api';

@Component({
  selector: 'app-patient-details',
  imports: [DatePipe, RouterLink],
  template: `
    <p><a routerLink="/patients">Back to patients</a></p>

    @if (patient.error(); as error) {
      <p class="error" role="alert">{{ errorText(error) }}</p>
    } @else if (patient.hasValue()) {
      @let p = patient.value();
      <div class="page-head">
        <h1><bdi>{{ p.fullName }}</bdi></h1>
        <div class="actions">
          <a class="button" [routerLink]="['/patients', p.id, 'edit']">Edit</a>
          <button type="button" class="button danger" (click)="askToDelete()">Delete</button>
        </div>
      </div>

      <dl class="panel">
        <div><dt>Phone Number</dt><dd>{{ p.phoneNumber }}</dd></div>
        <div><dt>Date of Birth</dt><dd>{{ p.dateOfBirth }}</dd></div>
        <div><dt>Gender</dt><dd>{{ p.gender }}</dd></div>
        <div><dt>Address</dt><dd dir="auto">{{ p.address ?? 'Not provided' }}</dd></div>
        <div><dt>Medical Notes</dt><dd dir="auto">{{ p.medicalNotes ?? 'Not provided' }}</dd></div>
        <div><dt>Created At</dt><dd>{{ p.createdAt | date: 'yyyy-MM-dd HH:mm' }}</dd></div>
      </dl>

      <dialog #dialog aria-labelledby="delete-title">
        <h2 id="delete-title">Delete this patient record?</h2>
        <p>
          <bdi>{{ p.fullName }}</bdi> will be deleted permanently. Only delete a record that was created by
          mistake.
        </p>
        <label>
          <input #confirm type="checkbox" [checked]="confirmed()" (change)="confirmed.set(confirm.checked)" />
          This record was created by mistake
        </label>
        @if (deleteError(); as message) {
          <p class="error" role="alert">{{ message }}</p>
        }
        <div class="actions">
          <button type="button" class="button danger" [disabled]="!confirmed() || deleting()" (click)="remove()">
            Delete record
          </button>
          <button type="button" class="button quiet" (click)="dialog.close()">Keep record</button>
        </div>
      </dialog>
    } @else {
      <p>Loading patient…</p>
    }
  `,
  styles: `
    dl { margin: 0; }
    dl div { display: grid; grid-template-columns: 11rem 1fr; gap: 0.25rem 1rem; padding: 0.875rem 1.25rem; }
    dl div + div { border-top: 1px solid var(--line); }
    dt { color: var(--muted); }
    dd { margin: 0; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 40rem) { dl div { grid-template-columns: 1fr; } }
    dialog {
      width: min(28rem, calc(100vw - 2rem)); padding: 1.5rem; border: 1px solid var(--line);
      border-radius: var(--radius); background: var(--surface); color: var(--ink);
    }
    dialog::backdrop { background: rgb(8 20 17 / 0.55); }
    dialog h2 { margin: 0; font-size: 1.25rem; }
    dialog label { display: flex; gap: 0.625rem; align-items: center; margin-bottom: 1.25rem; }
    dialog .error { margin-bottom: 1.25rem; }
  `,
})
export class PatientDetails {
  readonly id = input.required<string>();

  private readonly api = inject(PatientsApi);
  private readonly router = inject(Router);
  private readonly notice = inject(NoticeService);
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly patient = httpResource<Patient>(() => `/api/patients/${this.id()}`);
  protected readonly confirmed = signal(false);
  protected readonly deleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  protected askToDelete(): void {
    this.confirmed.set(false);
    this.deleteError.set(null);
    this.dialog()?.nativeElement.showModal();
  }

  protected remove(): void {
    this.deleting.set(true);
    this.deleteError.set(null);
    this.api.deleteCreatedByMistake(this.id()).subscribe({
      next: ({ message }) => {
        this.notice.show(message);
        this.router.navigate(['/patients']);
      },
      error: (error) => {
        this.deleting.set(false);
        this.deleteError.set(this.errorText(error));
      },
    });
  }

  protected errorText(error: unknown): string {
    return apiErrors(error)[0].message;
  }
}
