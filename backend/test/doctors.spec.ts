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

const omar = {
  name: 'Dr. Omar',
  phoneCountry: 'JO',
  phoneNumber: '+962791234567',
  specialty: 'Endodontics',
};

const http = () => request(app.getHttpServer());
const as = (clinic: number) => ({ 'X-Clinic-Id': String(clinic) });
const create = (body: object, clinic = clinicA) => http().post('/doctors').set(as(clinic)).send(body);
const list = (clinic = clinicA) => http().get('/doctors').set(as(clinic));
const get = (id: number | string, clinic = clinicA) => http().get(`/doctors/${id}`).set(as(clinic));
const update = (id: number, body: object, clinic = clinicA) =>
  http().put(`/doctors/${id}`).set(as(clinic)).send(body);

async function createdId(body: object, clinic = clinicA): Promise<number> {
  const response = await create(body, clinic).expect(201);
  return response.body.doctor.id;
}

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

describe('Create doctor', () => {
  it('T1 (AC52): creates a doctor in the clinic and generates Created At', async () => {
    const { body } = await create(omar).expect(201);
    expect(body.message).toBe('Doctor created successfully.');
    expect(body.doctor).toMatchObject(omar);
    expect(Math.abs(Date.now() - Date.parse(body.doctor.createdAt))).toBeLessThan(60_000);
  });

  it('preserves intended capitalization in stored/displayed name while trimming and collapsing spaces', async () => {
    const { body } = await create({ ...omar, name: '  Dr.   Omar   Ahmad  ' }).expect(201);
    expect(body.doctor.name).toBe('Dr. Omar Ahmad');
  });

  it.each([
    ['name', 'M49', 'Doctor name is required.'],
    ['phoneNumber', 'M50', 'Doctor phone is required.'],
    ['specialty', 'M51', 'Doctor specialty is required.'],
  ])('T2-T4 (AC53): rejects missing or blank %s', async (field, code, message) => {
    for (const value of ['', '   ', undefined]) {
      const { body } = await create({ ...omar, [field]: value }).expect(400);
      expect(body.errors).toEqual([{ code, message, field }]);
    }
    expect(await prisma.doctor.count()).toBe(0);
  });

  it('T5 (AC54): rejects duplicate doctor name in the same clinic even when phone differs', async () => {
    await create(omar).expect(201);
    const { body } = await create({
      ...omar,
      phoneNumber: '+962780000000',
      specialty: 'Orthodontics',
    }).expect(409);
    expect(body.errors).toEqual([
      { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
    ]);
  });

  it('T6 (AC54): allows the same doctor name in another clinic', async () => {
    await create(omar, clinicA).expect(201);
    const { body } = await create(
      { ...omar, phoneNumber: '+962791112233', specialty: 'General Dentistry' },
      clinicB,
    ).expect(201);
    expect(body.message).toBe('Doctor created successfully.');
  });

  it('T7 (AC73): rejects normalized and case-insensitive duplicate doctor names in the same clinic', async () => {
    await create(omar).expect(201);
    for (const duplicateName of [' dr. omar ', 'Dr.  Omar']) {
      const { body } = await create({ ...omar, name: duplicateName }).expect(409);
      expect(body.errors).toEqual([
        { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
      ]);
    }
  });

  it('T8 (AC74): rejects invalid phone numbers violating Spec 001 R3 with M6', async () => {
    for (const invalidPhone of ['+962 79-123-4567', '123']) {
      const { body } = await create({ ...omar, phoneNumber: invalidPhone }).expect(400);
      expect(body.errors).toEqual([
        { code: 'M6', message: 'Please enter a valid phone number.', field: 'phoneNumber' },
      ]);
    }
  });

  it('T9 (AC55): rejects manual Created At on create with M57', async () => {
    const { body } = await create({ ...omar, createdAt: '2020-01-01T00:00:00Z' }).expect(400);
    expect(body.errors).toEqual([
      {
        code: 'M57',
        message: 'Created At is system-generated and cannot be manually set or changed.',
        field: 'createdAt',
      },
    ]);
  });
});

describe('List and view doctor', () => {
  it('T10 (AC56): returns an empty list when the clinic has no doctors', async () => {
    const { body } = await list(clinicA).expect(200);
    expect(body).toEqual({ items: [] });
  });

  it('T11 (AC56): returns only the current clinic doctors sorted A-Z without pagination', async () => {
    await create({ ...omar, name: 'Dr. Zaid' }, clinicA).expect(201);
    await create({ ...omar, name: 'Dr. Ali' }, clinicA).expect(201);
    await create({ ...omar, name: 'Dr. Mona' }, clinicB).expect(201);

    const { body } = await list(clinicA).expect(200);
    expect(body.items.map((d: { name: string }) => d.name)).toEqual(['Dr. Ali', 'Dr. Zaid']);
    expect(body.page).toBeUndefined();
    expect(body.totalPages).toBeUndefined();
  });

  it('T12 (AC57): returns doctor details including Created At', async () => {
    const id = await createdId(omar, clinicA);
    const { body } = await get(id, clinicA).expect(200);
    expect(body).toMatchObject(omar);
    expect(typeof body.createdAt).toBe('string');
  });

  it('T13 (AC58): rejects non-existent doctor ID with M55', async () => {
    const { body } = await get(999999, clinicA).expect(404);
    expect(body.errors).toEqual([
      { code: 'M55', message: 'The requested doctor could not be found.' },
    ]);
  });

  it('T14 (AC58): rejects cross-clinic doctor details and update with M56 without exposing Clinic B data', async () => {
    const clinicBDoctorId = await createdId(omar, clinicB);

    const getRes = await get(clinicBDoctorId, clinicA).expect(403);
    expect(getRes.body.errors).toEqual([
      { code: 'M56', message: 'You do not have permission to access this doctor.' },
    ]);

    const putRes = await update(clinicBDoctorId, omar, clinicA).expect(403);
    expect(putRes.body.errors).toEqual([
      { code: 'M56', message: 'You do not have permission to access this doctor.' },
    ]);
  });
});

describe('Update doctor & unsupported operations', () => {
  it('T15 (AC59): updates doctor fields and preserves immutable Created At', async () => {
    const id = await createdId(omar, clinicA);
    const before = (await get(id, clinicA).expect(200)).body;

    const updatedInput = {
      name: 'Dr. Omar Ahmad',
      phoneCountry: 'JO',
      phoneNumber: '+962799999999',
      specialty: 'General Dentistry',
    };
    const { body } = await update(id, updatedInput, clinicA).expect(200);
    expect(body.message).toBe('Doctor information updated successfully.');
    expect(body.doctor).toMatchObject(updatedInput);
    expect(body.doctor.createdAt).toBe(before.createdAt);
  });

  it('T16 (AC60): enforces name uniqueness on update while allowing same doctor to keep its name', async () => {
    await create(omar, clinicA).expect(201);
    const linaId = await createdId({ ...omar, name: 'Dr. Lina' }, clinicA);

    const conflict = await update(linaId, omar, clinicA).expect(409);
    expect(conflict.body.errors).toEqual([
      { code: 'M52', message: 'A doctor with this name already exists in this clinic.' },
    ]);

    const sameNameUpdate = await update(
      linaId,
      { ...omar, name: 'Dr. Lina', phoneNumber: '+962798887766' },
      clinicA,
    ).expect(200);
    expect(sameNameUpdate.body.message).toBe('Doctor information updated successfully.');
    expect(sameNameUpdate.body.doctor.phoneNumber).toBe('+962798887766');
  });

  it('T9 (AC55): rejects manual Created At on update with M57', async () => {
    const id = await createdId(omar, clinicA);
    const { body } = await update(
      id,
      { ...omar, createdAt: '2020-01-01T00:00:00Z' },
      clinicA,
    ).expect(400);
    expect(body.errors).toEqual([
      {
        code: 'M57',
        message: 'Created At is system-generated and cannot be manually set or changed.',
        field: 'createdAt',
      },
    ]);
  });

  it('T2-T4, T8 (AC53, AC74): rejects blank fields and invalid phone on update', async () => {
    const id = await createdId(omar, clinicA);
    const blankName = await update(id, { ...omar, name: '   ' }, clinicA).expect(400);
    expect(blankName.body.errors[0].code).toBe('M49');

    const badPhone = await update(id, { ...omar, phoneNumber: '123' }, clinicA).expect(400);
    expect(badPhone.body.errors[0].code).toBe('M6');
  });

  it('T17 (AC61): does not provide delete, activate, or deactivate endpoints', async () => {
    const id = await createdId(omar, clinicA);
    await http().delete(`/doctors/${id}`).set(as(clinicA)).expect(404);
    await http().patch(`/doctors/${id}/activate`).set(as(clinicA)).expect(404);
    await http().patch(`/doctors/${id}/deactivate`).set(as(clinicA)).expect(404);
  });
});
