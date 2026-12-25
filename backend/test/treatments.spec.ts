import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { testDatabaseUrl } from './test-database.js';

let app: INestApplication;
let prisma: PrismaService;
let clinicA: number;
let clinicB: number;

const filling = {
  name: 'Dental Filling',
  description: 'Composite tooth filling',
  price: 120.0,
};

const http = () => request(app.getHttpServer());
const as = (clinic: number) => ({ 'X-Clinic-Id': String(clinic) });
const create = (body: object, clinic = clinicA) => http().post('/treatments').set(as(clinic)).send(body);
const list = (page?: number, clinic = clinicA) =>
  http()
    .get(page ? `/treatments?page=${page}` : '/treatments')
    .set(as(clinic));
const get = (id: number | string, clinic = clinicA) => http().get(`/treatments/${id}`).set(as(clinic));
const update = (id: number, body: object, clinic = clinicA) =>
  http().put(`/treatments/${id}`).set(as(clinic)).send(body);

async function createdId(body: object, clinic = clinicA): Promise<number> {
  const response = await create(body, clinic).expect(201);
  return response.body.treatment.id;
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

  const a = await prisma.clinic.create({ data: { name: 'Clinic A' } });
  const b = await prisma.clinic.create({ data: { name: 'Clinic B' } });
  clinicA = a.id;
  clinicB = b.id;
});

describe('Create and update predefined treatments', () => {
  it('T1 (AC62): creates a predefined treatment with M58 and 2-decimal USD price', async () => {
    const response = await create(filling).expect(201);

    expect(response.body.message).toBe('Predefined treatment created successfully.');
    expect(response.body.treatment).toMatchObject({
      name: 'Dental Filling',
      description: 'Composite tooth filling',
      price: '120.00',
    });
    expect(response.body.treatment.id).toEqual(expect.any(Number));
  });

  it('T2–T4 (AC63): rejects missing or blank required fields with M59, M61, M63', async () => {
    for (const name of ['', '   ']) {
      const res = await create({ ...filling, name }).expect(400);
      expect(res.body.errors).toContainEqual({
        code: 'M59',
        message: 'Treatment name is required.',
        field: 'name',
      });
    }

    for (const description of ['', '   ']) {
      const res = await create({ ...filling, description }).expect(400);
      expect(res.body.errors).toContainEqual({
        code: 'M61',
        message: 'Treatment description is required.',
        field: 'description',
      });
    }

    for (const price of ['', '   ', null, undefined]) {
      const res = await create({ ...filling, price }).expect(400);
      expect(res.body.errors).toContainEqual({
        code: 'M63',
        message: 'Treatment price is required.',
        field: 'price',
      });
    }

    const id = await createdId(filling);
    const updateBlank = await update(id, { ...filling, name: '   ' }).expect(400);
    expect(updateBlank.body.errors[0].code).toBe('M59');
  });

  it('T5, T6 (AC64, AC75): enforces normalized case-insensitive uniqueness per clinic (M60)', async () => {
    await create({ name: 'Root Canal', description: 'Endodontic therapy', price: 250 }).expect(201);

    for (const dup of ['Root Canal', ' root canal ', 'Root  Canal']) {
      const res = await create({ name: dup, description: 'Duplicate', price: 250 }).expect(409);
      expect(res.body.errors).toEqual([
        { code: 'M60', message: 'A treatment with this name already exists in this clinic.' },
      ]);
    }

    const otherClinic = await create(
      { name: 'Root Canal', description: 'Endodontic therapy', price: 250 },
      clinicB,
    ).expect(201);
    expect(otherClinic.body.message).toBe('Predefined treatment created successfully.');
  });

  it('T7, T8 (AC65): enforces description max length of 1,000 characters (M62) and allows 1–1,000', async () => {
    const tooLong = await create({
      name: 'Crown',
      description: 'a'.repeat(1001),
      price: 300,
    }).expect(400);
    expect(tooLong.body.errors).toContainEqual({
      code: 'M62',
      message: 'Treatment description cannot exceed 1,000 characters. Please shorten your text and try again.',
      field: 'description',
    });

    await create({ name: 'Treatment A', description: 'x', price: 10 }).expect(201);
    await create({ name: 'Treatment B', description: 'y'.repeat(1000), price: 10 }).expect(201);
  });

  it('T9–T12 (AC66, AC76): validates positive USD price with up to 2 decimal places (M64, M69)', async () => {
    for (const price of [0, 0.0, '0.00', -5]) {
      const res = await create({ ...filling, price }).expect(400);
      expect(res.body.errors).toContainEqual({
        code: 'M64',
        message: 'Treatment price must be greater than 0.00 USD.',
        field: 'price',
      });
    }

    for (const price of [10.125, '10.125', 'abc']) {
      const res = await create({ ...filling, price }).expect(400);
      expect(res.body.errors).toContainEqual({
        code: 'M69',
        message: 'Treatment price must be a valid number greater than 0.00 USD with up to two decimal places.',
        field: 'price',
      });
    }

    const cases: Array<[number | string, string]> = [
      [0.01, '0.01'],
      [10, '10.00'],
      [10.5, '10.50'],
      [10.25, '10.25'],
    ];
    for (const [idx, [price, expected]] of cases.entries()) {
      const res = await create({ ...filling, name: `Treatment ${idx}`, price }).expect(201);
      expect(res.body.treatment.price).toBe(expected);
    }
  });

  it('T19 (AC70, AC75): updates treatment and enforces clinic uniqueness on update', async () => {
    const crownId = await createdId({
      name: 'Crown',
      description: 'Porcelain crown',
      price: 300,
    });
    await create(filling).expect(201);

    const updated = await update(crownId, {
      name: 'Crown',
      description: 'Full porcelain crown',
      price: 350,
    }).expect(200);
    expect(updated.body.message).toBe('Predefined treatment updated successfully.');
    expect(updated.body.treatment).toMatchObject({
      id: crownId,
      name: 'Crown',
      description: 'Full porcelain crown',
      price: '350.00',
    });

    const dup = await update(crownId, {
      name: 'Dental Filling',
      description: 'Full porcelain crown',
      price: 350,
    }).expect(409);
    expect(dup.body.errors).toEqual([
      { code: 'M60', message: 'A treatment with this name already exists in this clinic.' },
    ]);

    const after = await get(crownId).expect(200);
    expect(after.body.name).toBe('Crown');
  });
});

describe('List, details, pagination, and clinic isolation', () => {
  it('T13, T14 (AC67): returns empty list for new clinic and A–Z sorted clinic-scoped list', async () => {
    const empty = await list().expect(200);
    expect(empty.body).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });

    await create({ name: 'Root Canal', description: 'Root canal', price: 200 }).expect(201);
    await create({ name: 'Crown', description: 'Crown', price: 300 }).expect(201);
    await create({ name: 'Filling', description: 'Other clinic', price: 100 }, clinicB).expect(201);

    const res = await list().expect(200);
    expect(res.body.items.map((t: { name: string }) => t.name)).toEqual(['Crown', 'Root Canal']);
  });

  it('T15 (AC77): paginates at 10 treatments per page (1, 10, 11 records)', async () => {
    await create({ name: 'Treatment 01', description: 'Desc', price: 10 }).expect(201);
    const one = await list(1).expect(200);
    expect(one.body.items).toHaveLength(1);
    expect(one.body.totalPages).toBe(1);

    for (let i = 2; i <= 10; i++) {
      await create({
        name: `Treatment ${String(i).padStart(2, '0')}`,
        description: 'Desc',
        price: 10,
      }).expect(201);
    }
    const ten = await list(1).expect(200);
    expect(ten.body.items).toHaveLength(10);
    expect(ten.body.totalPages).toBe(1);

    await create({ name: 'Treatment 11', description: 'Desc', price: 10 }).expect(201);
    const page1 = await list(1).expect(200);
    const page2 = await list(2).expect(200);
    expect(page1.body.items).toHaveLength(10);
    expect(page1.body.totalPages).toBe(2);
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.items[0].name).toBe('Treatment 11');
  });

  it('T16–T18 (AC68, AC69): returns details for own treatment and rejects non-existent (M67) or cross-clinic (M68)', async () => {
    const crownId = await createdId({
      name: 'Crown',
      description: 'Porcelain crown',
      price: 300,
    });
    const clinicBId = await createdId(
      { name: 'Clinic B Treatment', description: 'Private', price: 150 },
      clinicB,
    );

    const details = await get(crownId).expect(200);
    expect(details.body).toMatchObject({
      id: crownId,
      name: 'Crown',
      description: 'Porcelain crown',
      price: '300.00',
    });

    const missing = await get(999999).expect(404);
    expect(missing.body.errors).toEqual([
      { code: 'M67', message: 'The requested predefined treatment could not be found.' },
    ]);

    const crossGet = await get(clinicBId).expect(403);
    expect(crossGet.body.errors).toEqual([
      { code: 'M68', message: 'You do not have permission to access this predefined treatment.' },
    ]);

    const crossPut = await update(clinicBId, filling).expect(403);
    expect(crossPut.body.errors).toEqual([
      { code: 'M68', message: 'You do not have permission to access this predefined treatment.' },
    ]);
  });

  it('T21 (AC72): does not expose delete, activate, or deactivate endpoints', async () => {
    const id = await createdId(filling);
    await http().delete(`/treatments/${id}`).set(as(clinicA)).expect(404);
    await http().post(`/treatments/${id}/activate`).set(as(clinicA)).expect(404);
    await http().post(`/treatments/${id}/deactivate`).set(as(clinicA)).expect(404);
  });
});
