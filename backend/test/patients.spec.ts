import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { testDatabaseUrl } from './test-database.js';

let app: INestApplication;
let prisma: PrismaService;
let clinicA: number;
let clinicB: number;

const PHONE_A = '+970599123456';
const PHONE_B = '+970568765432';
const PHONE_C = '+970599000111';

const sara = {
  fullName: 'Sara Ali',
  phoneCountry: 'PS',
  phoneNumber: PHONE_A,
  dateOfBirth: '1998-05-12',
  gender: 'Female',
};

const http = () => request(app.getHttpServer());
const as = (clinic: number) => ({ 'X-Clinic-Id': String(clinic) });
const create = (body: object, clinic = clinicA) => http().post('/patients').set(as(clinic)).send(body);
const update = (id: number, body: object, clinic = clinicA) =>
  http().put(`/patients/${id}`).set(as(clinic)).send(body);
const remove = (id: number, query = '?createdByMistake=true', clinic = clinicA) =>
  http().delete(`/patients/${id}${query}`).set(as(clinic));
const search = (term: string, clinic = clinicA) =>
  http().get('/patients').query({ search: term }).set(as(clinic));

async function createdId(body: object, clinic = clinicA): Promise<number> {
  const response = await create(body, clinic).expect(201);
  return response.body.patient.id;
}

const names = (response: { body: { items: { fullName: string }[] } }) =>
  response.body.items.map((patient) => patient.fullName);

beforeAll(async () => {
  process.env.DATABASE_URL = testDatabaseUrl();
  process.env.NODE_ENV = 'test';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(() => app?.close());

beforeEach(async () => {
  await prisma.treatmentPlan.deleteMany();
  await prisma.predefinedTreatment.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.clinic.deleteMany();
  clinicA = (await prisma.clinic.create({ data: { name: 'Clinic A' } })).id;
  clinicB = (await prisma.clinic.create({ data: { name: 'Clinic B' } })).id;
});

afterEach(() => vi.unstubAllEnvs());

describe('Create patient', () => {
  it('T01 (AC1): creates a patient and generates Created At', async () => {
    const { body } = await create(sara).expect(201);
    expect(body.message).toBe('Patient created successfully.');
    expect(body.patient).toMatchObject({ ...sara, address: null, medicalNotes: null });
    expect(Math.abs(Date.now() - Date.parse(body.patient.createdAt))).toBeLessThan(60_000);
  });

  it.each([
    ['fullName', 'M3', 'Full Name is required.'],
    ['phoneNumber', 'M5', 'Phone Number is required.'],
    ['dateOfBirth', 'M7', 'Date of Birth is required.'],
    ['gender', 'M9', 'Gender is required.'],
  ])('T02 (AC2): rejects a missing %s', async (field, code, message) => {
    for (const value of ['', undefined]) {
      const { body } = await create({ ...sara, [field]: value }).expect(400);
      expect(body.errors).toEqual([{ code, message, field }]);
    }
    expect(await prisma.patient.count()).toBe(0);
  });

  it('T02 (AC2): reports every invalid field at once', async () => {
    const { body } = await create({ phoneCountry: 'PS', phoneNumber: '12' }).expect(400);
    expect(body.errors.map((e: { code: string }) => e.code).sort()).toEqual(['M3', 'M6', 'M7', 'M9']);
  });

  it.each(['Sara Ali123', 'Sara@Ali', 'Sara', 'سارة علي١٢', 'Sara Al-Ali'])(
    'T03 (AC3): rejects the name "%s"',
    async (fullName) => {
      const { body } = await create({ ...sara, fullName }).expect(400);
      expect(body).toMatchObject({ code: 'M4', message: 'Please enter a valid name.' });
      expect(await prisma.patient.count()).toBe(0);
    },
  );

  it.each(['سارة علي', 'آلاء عبد الله', 'مُحَمَّد أحمد'])('R1: accepts the Arabic name "%s"', async (fullName) => {
    await create({ ...sara, fullName }).expect(201);
  });

  it('T04 (AC4): normalizes spaces in the name', async () => {
    const { body } = await create({ ...sara, fullName: '  Sara    Ali  ' }).expect(201);
    expect(body.patient.fullName).toBe('Sara Ali');
  });

  it.each([
    ['PS', '123'],
    ['PS', '0599-123-456'],
    ['PS', '0599 123 456'],
    ['PS', '+962791234567'],
    ['JO', '0599123456'],
    ['', '0599123456'],
    ['XX', '0599123456'],
  ])('T05 (AC5): rejects country "%s" with phone "%s"', async (phoneCountry, phoneNumber) => {
    const { body } = await create({ ...sara, phoneCountry, phoneNumber }).expect(400);
    expect(body).toMatchObject({ code: 'M6', message: 'Please enter a valid phone number.' });
  });

  it.each([
    ['PS', '0599123456', '+970599123456'],
    ['PS', '599123456', '+970599123456'],
    ['JO', '+962791234567', '+962791234567'],
    ['US', '2125550123', '+12125550123'],
  ])('R3: country %s accepts %s', async (phoneCountry, phoneNumber, saved) => {
    const { body } = await create({ ...sara, phoneCountry, phoneNumber }).expect(201);
    expect(body.patient.phoneNumber).toBe(saved);
  });

  it('T06 (AC6): rejects a future date of birth and accepts today', async () => {
    const day = (offset: number) => {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    };
    const { body } = await create({ ...sara, dateOfBirth: day(1) }).expect(400);
    expect(body).toMatchObject({ code: 'M8', message: 'Date of Birth cannot be in the future.' });
    await create({ ...sara, dateOfBirth: day(0) }).expect(201);
  });

  it('T07 (AC7): rejects a gender other than Male or Female', async () => {
    await create({ ...sara, gender: 'Other' }).expect(400);
    expect(await prisma.patient.count()).toBe(0);
  });

  it('T08 (AC8): rejects the same name and phone, however the phone was typed', async () => {
    await create(sara).expect(201);
    for (const phoneNumber of [PHONE_A, '0599123456']) {
      const { body } = await create({ ...sara, phoneNumber }).expect(409);
      expect(body).toMatchObject({ code: 'M2', message: 'Patient already exists.' });
    }
    expect(await prisma.patient.count()).toBe(1);
  });

  it('R7: saves only one of several identical requests sent together', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => create(sara)));
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
  });

  it('T09 (AC9): allows a match on only the name or only the phone', async () => {
    await create(sara).expect(201);
    await create({ ...sara, fullName: 'Omar Hassan', phoneNumber: PHONE_B }).expect(201);
    await create({ ...sara, phoneNumber: PHONE_C }).expect(201);
    await create({ ...sara, fullName: 'Lina Omar', phoneNumber: PHONE_B }).expect(201);
  });

  it('R7: allows the same patient in another clinic', async () => {
    await create(sara, clinicA).expect(201);
    await create(sara, clinicB).expect(201);
  });
});

describe('View and search patients', () => {
  it('T10 (AC10): finds patients by part of the name or phone', async () => {
    await create(sara).expect(201);
    await create({ ...sara, fullName: 'Omar Hassan', phoneNumber: PHONE_B }).expect(201);
    await create({ ...sara, fullName: 'Sara Hidden' }, clinicB).expect(201);

    expect(names(await search('Sar'))).toEqual(['Sara Ali']);
    expect(names(await search('omar'))).toEqual(['Omar Hassan']);
    expect(names(await search('599'))).toEqual(['Sara Ali']);
    expect(names(await search('876'))).toEqual(['Omar Hassan']);
    expect(names(await search('%'))).toEqual([]);
    expect(names(await search('zzz'))).toEqual([]);
  });

  it('R8: finds a phone typed with its local leading zero', async () => {
    await create({ ...sara, phoneCountry: 'JO', phoneNumber: '0791234567' }).expect(201);
    expect(names(await search('0791'))).toEqual(['Sara Ali']);
  });

  it('R9: lists only this clinic, newest first, 10 per page', async () => {
    await prisma.patient.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({
        clinicId: clinicA,
        fullName: `Patient ${String.fromCharCode(65 + i)}`,
        phoneCountry: 'PS',
        phoneNumber: PHONE_A,
        dateOfBirth: new Date('2000-01-01'),
        gender: 'Male' as const,
        createdAt: new Date(2026, 0, i + 1),
      })),
    });
    await create(sara, clinicB).expect(201);

    const first = await http().get('/patients').set(as(clinicA)).expect(200);
    expect(first.body).toMatchObject({ total: 12, totalPages: 2, page: 1 });
    expect(names(first)).toHaveLength(10);
    expect(names(first)[0]).toBe('Patient L');
    const second = await http().get('/patients?page=2').set(as(clinicA)).expect(200);
    expect(names(second)).toEqual(['Patient B', 'Patient A']);
  });

  it('R9: does not show a missing patient or one from another clinic', async () => {
    const other = await createdId(sara, clinicB);
    for (const id of [other, 999999, 'abc', '99999999999']) {
      const { body } = await http().get(`/patients/${id}`).set(as(clinicA)).expect(404);
      expect(JSON.stringify(body)).not.toContain('Sara');
    }
  });
});

describe('Update patient', () => {
  it('T11, T12 (AC11, AC12): saves all editable fields', async () => {
    const id = await createdId(sara);
    const changes = {
      fullName: 'Sarah Omar',
      phoneCountry: 'JO',
      phoneNumber: '+962791234567',
      dateOfBirth: '1999-01-02',
      gender: 'Male',
      address: 'Jenin',
      medicalNotes: 'Penicillin allergy',
    };
    const { body } = await update(id, changes).expect(200);
    expect(body.message).toBe('Patient information updated successfully.');
    const saved = await http().get(`/patients/${id}`).set(as(clinicA)).expect(200);
    expect(saved.body).toMatchObject(changes);
  });

  it('T13 (AC13): rejects a name or phone change that matches another patient', async () => {
    await createdId(sara);
    const b = await createdId({ ...sara, fullName: 'Lina Omar' });
    await createdId({ ...sara, fullName: 'Omar Hassan', phoneNumber: PHONE_C });
    const d = await createdId({ ...sara, fullName: 'Omar Hassan', phoneNumber: PHONE_B });

    const first = await update(b, sara).expect(409);
    expect(first.body.message).toBe('Patient already exists.');
    await update(d, { ...sara, fullName: 'Omar Hassan', phoneNumber: PHONE_C }).expect(409);
    expect((await prisma.patient.findUniqueOrThrow({ where: { id: b } })).fullName).toBe('Lina Omar');
    expect((await prisma.patient.findUniqueOrThrow({ where: { id: d } })).phoneNumber).toBe(PHONE_B);
  });

  it('R10: keeping the same name and phone is not a duplicate', async () => {
    const id = await createdId(sara);
    await update(id, { ...sara, address: 'Jenin' }).expect(200);
  });

  it('T19 (AC19): Created At never changes', async () => {
    const { body } = await create({ ...sara, createdAt: '2020-01-01T00:00:00Z' }).expect(201);
    expect(body.patient.createdAt).not.toContain('2020');
    const updated = await update(body.patient.id, {
      ...sara,
      address: 'Jenin',
      createdAt: '2020-01-01T00:00:00Z',
    }).expect(200);
    expect(updated.body.patient.createdAt).toBe(body.patient.createdAt);
  });
});

describe('Delete patient', () => {
  it('T14 (AC14): deletes a record confirmed as a mistake', async () => {
    const id = await createdId(sara);
    const { body } = await remove(id).expect(200);
    expect(body.message).toBe('Patient record deleted successfully.');
    expect(await prisma.patient.count()).toBe(0);
  });

  it('T15 (AC15): keeps a record that is not confirmed as a mistake', async () => {
    const id = await createdId(sara);
    await remove(id, '').expect(409);
    await remove(id, '?createdByMistake=false').expect(409);
    expect(await prisma.patient.count()).toBe(1);
  });

  it('T15 (AC15): keeps a record that has a treatment plan', async () => {
    const id = await createdId(sara);
    const doctor = await prisma.doctor.create({
      data: {
        clinicId: clinicA,
        name: 'Dr. Omar',
        normalizedName: 'dr. omar',
        phoneCountry: 'PS',
        phoneNumber: '+970599123456',
        specialty: 'General',
      },
    });
    const treatment = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Dental Filling',
        normalizedName: 'dental filling',
        description: 'Filling',
        price: '120.00',
      },
    });
    await prisma.treatmentPlan.create({
      data: {
        clinicId: clinicA,
        patientId: id,
        doctorId: doctor.id,
        treatmentId: treatment.id,
        fullCost: '120.00',
        finalCost: '120.00',
      },
    });
    const { body } = await remove(id).expect(409);
    expect(body.code).toBe('PATIENT_HAS_TREATMENT_PLANS');
    expect(await prisma.patient.count()).toBe(1);
  });
});

describe('Clinic isolation', () => {
  it('T20 (AC20): rejects updating or deleting a patient of another clinic', async () => {
    const id = await createdId(sara, clinicB);
    const before = await prisma.patient.findUniqueOrThrow({ where: { id } });

    const updated = await update(id, { ...sara, fullName: 'Changed Name' }).expect(403);
    expect(updated.body).toMatchObject({
      code: 'M10',
      message: 'You do not have permission to update this patient.',
    });
    const removed = await remove(id).expect(403);
    expect(removed.body).toMatchObject({
      code: 'M11',
      message: 'You do not have permission to delete this patient.',
    });
    expect(await prisma.patient.findUniqueOrThrow({ where: { id } })).toEqual(before);
  });

  it('rejects a missing or unknown clinic header', async () => {
    await http().get('/patients').expect(401);
    await http().get('/patients').set(as(999999)).expect(401);
  });

  it.each(['production', ''])('disables the clinic header when NODE_ENV is "%s"', async (env) => {
    vi.stubEnv('NODE_ENV', env);
    await http().get('/patients').set(as(clinicA)).expect(401);
  });
});
