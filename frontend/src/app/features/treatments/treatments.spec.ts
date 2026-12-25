import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../../app.routes';
import { NoticeService } from '../../core/notice.service';
import { Treatment } from './treatments.api';

const crown: Treatment = {
  id: 1,
  name: 'Crown',
  description: 'Porcelain crown',
  price: '300.00',
  createdAt: '2026-12-25T10:00:00.000Z',
  updatedAt: '2026-12-25T10:00:00.000Z',
};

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
    .expectOne((request) => request.urlWithParams === url || request.url === url)
    .flush(body, { status, statusText: String(status) });
  await settle();
  page = harness.routeNativeElement!;
}
function type(id: string, value: string) {
  const field = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
  field.value = value;
  field.dispatchEvent(new Event('input'));
}
const value = (id: string) => page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!.value;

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

describe('Treatments list', () => {
  it('T13 (AC67): displays M66 when the clinic has no predefined treatments', async () => {
    await open('/treatments');
    await reply('/api/treatments?page=1', {
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
    expect(page.textContent).toContain('No predefined treatments have been added to this clinic yet.');
  });

  it('T14, T15, T21 (AC67, AC77, AC72): displays treatments, pagination, and no delete/activate/deactivate actions', async () => {
    await open('/treatments');
    await reply('/api/treatments?page=1', {
      items: [crown],
      page: 1,
      pageSize: 10,
      total: 11,
      totalPages: 2,
    });

    expect(page.textContent).toContain('Crown');
    expect(page.textContent).toContain('$300.00');
    expect(page.textContent).toContain('Page 1 of 2');
    expect(page.textContent).not.toMatch(/\b(delete|activate|deactivate)\b/i);
  });
});

describe('Treatment details', () => {
  it('T16, T21 (AC68, AC72): displays Name, Description, and Price without delete/activate/deactivate actions', async () => {
    await open('/treatments/1');
    await reply('/api/treatments/1', crown);

    expect(page.textContent).toContain('Crown');
    expect(page.textContent).toContain('Porcelain crown');
    expect(page.textContent).toContain('$300.00');
    expect(page.textContent).not.toMatch(/\b(delete|activate|deactivate)\b/i);
  });

  it('T17, T18 (AC69): displays M67 or M68 when loading fails', async () => {
    await open('/treatments/999999');
    await reply(
      '/api/treatments/999999',
      { errors: [{ code: 'M67', message: 'The requested predefined treatment could not be found.' }] },
      404,
    );
    expect(page.textContent).toContain('The requested predefined treatment could not be found.');
  });
});

describe('Treatment form', () => {
  it('T1 (AC62): creates a predefined treatment and shows M58', async () => {
    await open('/treatments/new');
    await settle();

    type('name', 'Dental Filling');
    type('description', 'Composite tooth filling');
    type('price', '120.00');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/treatments');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Dental Filling',
      description: 'Composite tooth filling',
      price: '120.00',
    });
    req.flush({
      message: 'Predefined treatment created successfully.',
      treatment: { ...crown, id: 2, name: 'Dental Filling', description: 'Composite tooth filling', price: '120.00' },
    });
    await settle();

    expect(TestBed.inject(NoticeService).message()).toBe('Predefined treatment created successfully.');
  });

  it('T2–T4, T11, T12 (AC63, AC76): keeps form open and preserves entered values on validation errors', async () => {
    await open('/treatments/new');
    await settle();

    type('name', 'Dental Filling');
    type('description', 'Composite tooth filling');
    type('price', '10.125');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    await reply(
      '/api/treatments',
      {
        errors: [
          {
            code: 'M69',
            field: 'price',
            message:
              'Treatment price must be a valid number greater than 0.00 USD with up to two decimal places.',
          },
        ],
      },
      400,
    );

    expect(page.textContent).toContain(
      'Treatment price must be a valid number greater than 0.00 USD with up to two decimal places.',
    );
    expect(value('name')).toBe('Dental Filling');
    expect(value('description')).toBe('Composite tooth filling');
    expect(value('price')).toBe('10.125');
  });

  it('T19 (AC70): updates an existing treatment and shows M65', async () => {
    await open('/treatments/1/edit');
    await reply('/api/treatments/1', crown);

    type('description', 'Full porcelain crown');
    type('price', '350.00');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = http.expectOne('/api/treatments/1');
    expect(req.request.method).toBe('PUT');
    req.flush({
      message: 'Predefined treatment updated successfully.',
      treatment: { ...crown, description: 'Full porcelain crown', price: '350.00' },
    });
    await settle();

    expect(TestBed.inject(NoticeService).message()).toBe('Predefined treatment updated successfully.');
  });
});
