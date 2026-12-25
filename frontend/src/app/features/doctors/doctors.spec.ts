import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { NoticeService } from '../../core/notice.service';
import { Doctor } from './doctors.api';

const omar: Doctor = {
  id: 1,
  name: 'Dr. Omar',
  phoneCountry: 'JO',
  phoneNumber: '+962791234567',
  specialty: 'Endodontics',
  createdAt: '2026-12-01T10:00:00.000Z',
};
const countries = [
  { code: 'JO', callingCode: '+962' },
  { code: 'PS', callingCode: '+970' },
];

let http: HttpTestingController;
let harness: RouterTestingHarness;
let page: HTMLElement;

async function open(url: string) {
  harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  page = harness.routeNativeElement!;
}
async function settle() {
  await new Promise((resolve) => setTimeout(resolve));
  harness.detectChanges();
}
async function reply(url: string, body: object, status = 200) {
  http
    .expectOne((request) => request.url === url)
    .flush(body, { status, statusText: String(status) });
  await settle();
  page = harness.routeNativeElement!;
}
function type(id: string, value: string) {
  const field = page.querySelector<HTMLInputElement>(`#${id}`)!;
  field.value = value;
  field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
}
const value = (id: string) => page.querySelector<HTMLInputElement>(`#${id}`)!.value;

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

describe('Doctors list', () => {
  it('T10 (AC56): displays M54 when the clinic has no doctors', async () => {
    await open('/doctors');
    await reply('/api/doctors', { items: [] });
    expect(page.textContent).toContain('No doctors have been added to this clinic yet.');
  });

  it('T11, T17 (AC56, AC61): displays doctors without pagination or delete/activate/deactivate actions', async () => {
    await open('/doctors');
    await reply('/api/doctors', {
      items: [
        { ...omar, id: 2, name: 'Dr. Ali' },
        { ...omar, id: 3, name: 'Dr. Zaid' },
      ],
    });
    const rows = [...page.querySelectorAll('tbody tr')].map((r) => r.textContent);
    expect(rows[0]).toContain('Dr. Ali');
    expect(rows[1]).toContain('Dr. Zaid');
    expect(page.querySelector('nav.pages')).toBeNull();
    const labels = [...page.querySelectorAll('button, a')].map((el) => el.textContent?.trim());
    expect(labels).not.toContain('Delete');
    expect(labels).not.toContain('Activate');
    expect(labels).not.toContain('Deactivate');
  });
});

describe('Doctor details', () => {
  it('T12, T17 (AC57, AC61): shows Name, Phone, Specialty, and Created At without delete/activate/deactivate', async () => {
    await open('/doctors/1');
    await reply('/api/doctors/1', omar);
    expect(page.textContent).toContain('Dr. Omar');
    expect(page.textContent).toContain('+962791234567');
    expect(page.textContent).toContain('Endodontics');
    expect(page.textContent).toContain('2026-12-01');
    const labels = [...page.querySelectorAll('button, a')].map((el) => el.textContent?.trim());
    expect(labels).not.toContain('Delete');
    expect(labels).not.toContain('Activate');
    expect(labels).not.toContain('Deactivate');
  });

  it('T13 (AC58): displays M55 error when doctor does not exist', async () => {
    await open('/doctors/999999');
    await reply(
      '/api/doctors/999999',
      { errors: [{ code: 'M55', message: 'The requested doctor could not be found.' }] },
      404,
    );
    expect(page.textContent).toContain('The requested doctor could not be found.');
  });

  it('T14 (AC58): displays M56 error for cross-clinic doctor access', async () => {
    await open('/doctors/201');
    await reply(
      '/api/doctors/201',
      { errors: [{ code: 'M56', message: 'You do not have permission to access this doctor.' }] },
      403,
    );
    expect(page.textContent).toContain('You do not have permission to access this doctor.');
  });
});

describe('Doctor form', () => {
  it('T1 (AC52): creates a doctor and shows M48 notice', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', 'Dr. Omar');
    type('phoneCountry', 'JO');
    type('phoneNumber', '+962791234567');
    type('specialty', 'Endodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    expect(request.request.method).toBe('POST');
    request.flush({ message: 'Doctor created successfully.', doctor: omar }, { status: 201, statusText: 'Created' });
    await settle();

    expect(TestBed.inject(NoticeService).message()).toBe('Doctor created successfully.');
  });

  it('T2-T5, T7, T8 (AC53, AC54, AC73, AC74): shows validation errors and preserves entered form values', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', '   ');
    type('phoneCountry', 'JO');
    type('phoneNumber', '123');
    type('specialty', 'Endodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      {
        errors: [
          { code: 'M49', message: 'Doctor name is required.', field: 'name' },
          { code: 'M6', message: 'Please enter a valid phone number.', field: 'phoneNumber' },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.textContent).toContain('Doctor name is required.');
    expect(page.textContent).toContain('Please enter a valid phone number.');
    expect(value('name')).toBe('   ');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('123');
    expect(value('specialty')).toBe('Endodontics');
  });

  it('T15, T16 (AC59, AC60): loads existing doctor for edit and submits update with M53', async () => {
    await open('/doctors/1/edit');
    await reply('/api/countries', countries);
    await reply('/api/doctors/1', omar);

    expect(value('name')).toBe('Dr. Omar');
    type('specialty', 'General Dentistry');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors/1');
    expect(request.request.method).toBe('PUT');
    request.flush({
      message: 'Doctor information updated successfully.',
      doctor: { ...omar, specialty: 'General Dentistry' },
    });
    await settle();

    expect(TestBed.inject(NoticeService).message()).toBe('Doctor information updated successfully.');
  });

  it('T3 (AC53): blank phone on create displays M50 and preserves Name and Specialty', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', 'Dr. Omar');
    type('phoneCountry', 'JO');
    type('phoneNumber', '   ');
    type('specialty', 'Endodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      { errors: [{ code: 'M50', message: 'Doctor phone is required.', field: 'phoneNumber' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.textContent).toContain('Doctor phone is required.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('   ');
    expect(value('specialty')).toBe('Endodontics');
  });

  it('T3 (AC53): blank phone on update displays M50 and preserves Name and Specialty', async () => {
    await open('/doctors/1/edit');
    await reply('/api/countries', countries);
    await reply('/api/doctors/1', omar);

    type('phoneNumber', '   ');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors/1');
    expect(request.request.method).toBe('PUT');
    request.flush(
      { errors: [{ code: 'M50', message: 'Doctor phone is required.', field: 'phoneNumber' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.textContent).toContain('Doctor phone is required.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneNumber')).toBe('   ');
    expect(value('specialty')).toBe('Endodontics');
  });

  it('T4 (AC53): blank specialty on create displays M51 and preserves Name and Phone', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', 'Dr. Omar');
    type('phoneCountry', 'JO');
    type('phoneNumber', '+962791234567');
    type('specialty', '   ');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      { errors: [{ code: 'M51', message: 'Doctor specialty is required.', field: 'specialty' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.textContent).toContain('Doctor specialty is required.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962791234567');
    expect(value('specialty')).toBe('   ');
  });

  it('T4 (AC53): blank specialty on update displays M51 and preserves Name and Phone', async () => {
    await open('/doctors/1/edit');
    await reply('/api/countries', countries);
    await reply('/api/doctors/1', omar);

    type('specialty', '   ');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors/1');
    expect(request.request.method).toBe('PUT');
    request.flush(
      { errors: [{ code: 'M51', message: 'Doctor specialty is required.', field: 'specialty' }] },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.textContent).toContain('Doctor specialty is required.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962791234567');
    expect(value('specialty')).toBe('   ');
  });

  it('T5 (AC54): duplicate doctor name on create displays M52 and preserves entered values', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', 'Dr. Omar');
    type('phoneCountry', 'JO');
    type('phoneNumber', '+962780000000');
    type('specialty', 'Orthodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      {
        errors: [
          { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
        ],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(page.textContent).toContain('A doctor with this name already exists in this clinic.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962780000000');
    expect(value('specialty')).toBe('Orthodontics');
  });

  it('T7a (AC73): leading/trailing spaces and lowercase duplicate name (" dr. omar ") displays M52 and preserves entered values', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', ' dr. omar ');
    type('phoneCountry', 'JO');
    type('phoneNumber', '+962780000000');
    type('specialty', 'Orthodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      {
        errors: [
          { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
        ],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(page.textContent).toContain('A doctor with this name already exists in this clinic.');
    expect(value('name')).toBe(' dr. omar ');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962780000000');
    expect(value('specialty')).toBe('Orthodontics');
  });

  it('T7b (AC73): consecutive internal spaces duplicate name ("Dr.  Omar") displays M52 and preserves entered values', async () => {
    await open('/doctors/new');
    await reply('/api/countries', countries);
    type('name', 'Dr.  Omar');
    type('phoneCountry', 'JO');
    type('phoneNumber', '+962780000000');
    type('specialty', 'Orthodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors');
    request.flush(
      {
        errors: [
          { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
        ],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(page.textContent).toContain('A doctor with this name already exists in this clinic.');
    expect(value('name')).toBe('Dr.  Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962780000000');
    expect(value('specialty')).toBe('Orthodontics');
  });

  it('T16 (AC60): duplicate name during edit displays M52 without losing entered values', async () => {
    await open('/doctors/1/edit');
    await reply('/api/countries', countries);
    await reply('/api/doctors/1', { ...omar, id: 2, name: 'Dr. Lina' });

    type('name', 'Dr. Omar');
    type('specialty', 'Orthodontics');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/doctors/1');
    expect(request.request.method).toBe('PUT');
    request.flush(
      {
        errors: [
          { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
        ],
      },
      { status: 409, statusText: 'Conflict' },
    );
    await settle();

    expect(page.textContent).toContain('A doctor with this name already exists in this clinic.');
    expect(value('name')).toBe('Dr. Omar');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('+962791234567');
    expect(value('specialty')).toBe('Orthodontics');
  });
});
