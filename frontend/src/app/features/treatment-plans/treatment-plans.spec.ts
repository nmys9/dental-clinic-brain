import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { NoticeService } from '../../core/notice.service';
import { TreatmentPlan } from './treatment-plans.api';

const samplePlan: TreatmentPlan = {
  id: 1,
  patientId: 10,
  patientName: 'Sara Ali',
  doctorId: 20,
  doctorName: 'Dr. Omar',
  treatmentId: 30,
  treatmentName: 'Dental Filling',
  description: null,
  fullCost: '120.00',
  discountPercent: 0,
  finalCost: '120.00',
  status: 'Active',
  createdAt: '2026-12-25T10:00:00.000Z',
};

let http: HttpTestingController;
let harness: RouterTestingHarness;
let page: HTMLElement;

async function open(url: string) {
  harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await settle();
}

async function settle() {
  await new Promise((resolve) => setTimeout(resolve));
  harness.detectChanges();
  page = harness.routeNativeElement!;
}

async function reply(url: string, body: object, status = 200) {
  http
    .expectOne((request) => request.urlWithParams === url || request.url === url)
    .flush(body, { status, statusText: String(status) });
  await settle();
}

function setSelect(id: string, value: string) {
  const select = page.querySelector<HTMLSelectElement>(`#${id}`)!;
  select.value = value;
  select.dispatchEvent(new Event('change'));
}

function type(id: string, value: string) {
  const field = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
  field.value = value;
  field.dispatchEvent(new Event('input'));
}

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  http = TestBed.inject(HttpTestingController);
});

describe('Treatment plans list', () => {
  it('T19 (AC31): displays M37 when clinic has 0 treatment plans', async () => {
    await open('/treatment-plans');
    await reply('/api/treatment-plans?page=1', {
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
    expect(page.textContent).toContain('No treatment plans have been added to this clinic yet.');
  });

  it('T18 (AC30): displays Patient, Responsible Doctor, Status, View details, and pagination without search/filter/sort', async () => {
    await open('/treatment-plans');
    await reply('/api/treatment-plans?page=1', {
      items: [
        {
          id: 1,
          patientName: 'Sara Ali',
          doctorName: 'Dr. Omar',
          status: 'Active',
          createdAt: '2026-12-25T10:00:00.000Z',
        },
      ],
      page: 1,
      pageSize: 10,
      total: 12,
      totalPages: 2,
    });

    expect(page.textContent).toContain('Sara Ali');
    expect(page.textContent).toContain('Dr. Omar');
    expect(page.textContent).toContain('Active');
    expect(page.textContent).toContain('View details');
    expect(page.textContent).toContain('Page 1 of 2');
    expect(page.querySelector('input[type="search"]')).toBeNull();
  });
});

describe('Treatment plan details', () => {
  it('AC32 (core fields): displays all 9 core fields and M38 placeholder for blank description', async () => {
    await open('/treatment-plans/1');
    await reply('/api/treatment-plans/1', samplePlan);

    expect(page.textContent).toContain('Sara Ali');
    expect(page.textContent).toContain('Dr. Omar');
    expect(page.textContent).toContain('Dental Filling');
    expect(page.textContent).toContain('No description has been added yet.');
    expect(page.textContent).toContain('$120.00');
    expect(page.textContent).toContain('0%');
    expect(page.textContent).toContain('Active');
  });

  it('T21–T22 (AC33): displays M39 or M40 when loading fails', async () => {
    await open('/treatment-plans/999999');
    await reply(
      '/api/treatment-plans/999999',
      {
        code: 'M39',
        message: 'The requested treatment plan could not be found.',
        errors: [{ code: 'M39', message: 'The requested treatment plan could not be found.' }],
      },
      404,
    );
    expect(page.textContent).toContain('The requested treatment plan could not be found.');
  });
});

describe('Create and edit treatment plan form', () => {
  it('T8 (AC25): blocks create with M17 when clinic has no patients', async () => {
    await open('/treatment-plans/new');
    await reply('/api/patients?page=1', { items: [], page: 1, total: 0, totalPages: 1 });
    await reply('/api/doctors', { items: [] });
    await reply('/api/treatments?page=1', { items: [], page: 1, pageSize: 10, total: 0, totalPages: 1 });

    expect(page.textContent).toContain(
      'No patients have been added to this clinic yet. Please add a patient before creating a treatment plan.',
    );
  });

  it('T4 (AC24): preserves entered form data when validation fails on create', async () => {
    await open('/treatment-plans/new');
    await reply('/api/patients?page=1', {
      items: [{ id: 10, fullName: 'Sara Ali', phoneCountry: 'PS', phoneNumber: '+970599123456', dateOfBirth: '1995-01-01', gender: 'Female', address: null, medicalNotes: null, createdAt: '' }],
      page: 1,
      total: 1,
      totalPages: 1,
    });
    await reply('/api/doctors', {
      items: [{ id: 20, name: 'Dr. Omar', phoneCountry: 'PS', phoneNumber: '+970599654321', specialty: 'General', createdAt: '' }],
    });
    await reply('/api/treatments?page=1', {
      items: [{ id: 30, name: 'Dental Filling', description: 'Filling', price: '120.00', createdAt: '', updatedAt: '' }],
      page: 1,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    });

    setSelect('patientId', '10');
    setSelect('doctorId', '20');
    setSelect('treatmentId', '30');
    type('description', 'Upper left tooth');
    type('discountPercent', '-1');

    page.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await settle();

    await reply(
      '/api/treatment-plans',
      {
        code: 'M25',
        message: 'Discount cannot be negative. Please enter a whole number between 0 and 50.',
        field: 'discountPercent',
        errors: [
          {
            code: 'M25',
            message: 'Discount cannot be negative. Please enter a whole number between 0 and 50.',
            field: 'discountPercent',
          },
        ],
      },
      400,
    );

    expect(page.textContent).toContain(
      'Discount cannot be negative. Please enter a whole number between 0 and 50.',
    );
    expect(page.querySelector<HTMLTextAreaElement>('#description')!.value).toBe('Upper left tooth');
    expect(page.querySelector<HTMLInputElement>('#discountPercent')!.value).toBe('-1');
  });

  it('T1 (AC21): submits valid form and shows M31 notice', async () => {
    const notice = TestBed.inject(NoticeService);
    await open('/treatment-plans/new');
    await reply('/api/patients?page=1', {
      items: [{ id: 10, fullName: 'Sara Ali', phoneCountry: 'PS', phoneNumber: '+970599123456', dateOfBirth: '1995-01-01', gender: 'Female', address: null, medicalNotes: null, createdAt: '' }],
      page: 1,
      total: 1,
      totalPages: 1,
    });
    await reply('/api/doctors', {
      items: [{ id: 20, name: 'Dr. Omar', phoneCountry: 'PS', phoneNumber: '+970599654321', specialty: 'General', createdAt: '' }],
    });
    await reply('/api/treatments?page=1', {
      items: [{ id: 30, name: 'Dental Filling', description: 'Filling', price: '120.00', createdAt: '', updatedAt: '' }],
      page: 1,
      pageSize: 10,
      total: 1,
      totalPages: 1,
    });

    setSelect('patientId', '10');
    setSelect('doctorId', '20');
    setSelect('treatmentId', '30');

    page.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await settle();

    await reply('/api/treatment-plans', {
      message: 'Treatment plan created successfully.',
      treatmentPlan: samplePlan,
    });

    expect(notice.message()).toBe('Treatment plan created successfully.');
  });
});
