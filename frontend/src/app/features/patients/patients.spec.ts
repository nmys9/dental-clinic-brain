import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { NoticeService } from '../../core/notice.service';
import { Patient } from './patients.api';

const sara: Patient = {
  id: 7,
  fullName: 'Sara Ali',
  phoneCountry: 'PS',
  phoneNumber: '+970599123456',
  dateOfBirth: '1998-05-12',
  gender: 'Female',
  address: null,
  medicalNotes: null,
  createdAt: '2026-12-01T10:00:00.000Z',
};
const countries = [
  { code: 'PS', callingCode: '+970' },
  { code: 'JO', callingCode: '+962' },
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
const button = (text: string) =>
  [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;

beforeEach(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(),
      provideHttpClientTesting(),
    ],
  });
  http = TestBed.inject(HttpTestingController);
});

describe('Patient form', () => {
  it('shows each error and keeps everything that was typed', async () => {
    await open('/patients/new');
    await reply('/api/countries', countries);
    type('fullName', 'Sara Ali123');
    type('phoneCountry', 'JO');
    type('phoneNumber', '123');
    type('medicalNotes', 'Asthma');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const request = http.expectOne('/api/patients');
    expect(request.request.body).toMatchObject({ fullName: 'Sara Ali123', phoneCountry: 'JO' });
    request.flush(
      {
        errors: [
          { code: 'M4', message: 'Please enter a valid name.', field: 'fullName' },
          { code: 'M6', message: 'Please enter a valid phone number.', field: 'phoneNumber' },
          { code: 'M9', message: 'Gender is required.', field: 'gender' },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(page.querySelector('#fullName-error')!.textContent).toBe('Please enter a valid name.');
    expect(page.querySelector('#phoneNumber-error')!.textContent).toBe('Please enter a valid phone number.');
    expect(page.querySelector('#gender-error')!.textContent).toBe('Gender is required.');
    expect(value('fullName')).toBe('Sara Ali123');
    expect(value('phoneCountry')).toBe('JO');
    expect(value('phoneNumber')).toBe('123');
    expect(value('medicalNotes')).toBe('Asthma');
  });

  it('fills the form when editing and shows a duplicate message', async () => {
    await open('/patients/7/edit');
    await reply('/api/countries', countries);
    await reply('/api/patients/7', sara);
    expect(value('fullName')).toBe('Sara Ali');
    expect(value('phoneCountry')).toBe('PS');

    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await reply('/api/patients/7', { errors: [{ code: 'M2', message: 'Patient already exists.' }] }, 409);
    expect(page.querySelector('[role="alert"]')!.textContent).toContain('Patient already exists.');
    expect(value('fullName')).toBe('Sara Ali');
  });
});

describe('Patient list', () => {
  it('shows an empty state', async () => {
    await open('/patients');
    await reply('/api/patients', { items: [], page: 1, total: 0, totalPages: 1 });
    expect(page.textContent).toContain('No patients have been added to this clinic yet.');
  });

  it('opens the next page', async () => {
    await open('/patients?q=sara');
    await reply('/api/patients', { items: [sara], page: 1, total: 11, totalPages: 2 });
    expect(page.textContent).toContain('Page 1 of 2');
    button('Next').click();
    await settle();
    const request = http.expectOne((r) => r.url === '/api/patients');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('search')).toBe('sara');
  });
});

describe('Patient details', () => {
  it('deletes only after the user confirms the record was a mistake', async () => {
    await open('/patients/7');
    await reply('/api/patients/7', sara);
    button('Delete').click();
    await settle();
    expect(button('Delete record').disabled).toBe(true);

    page.querySelector<HTMLInputElement>('dialog input')!.click();
    await settle();
    button('Delete record').click();
    const request = http.expectOne((r) => r.method === 'DELETE');
    expect(request.request.urlWithParams).toBe('/api/patients/7?createdByMistake=true');
    request.flush({ message: 'Patient record deleted successfully.' });
    expect(TestBed.inject(NoticeService).message()).toBe('Patient record deleted successfully.');
  });
});
