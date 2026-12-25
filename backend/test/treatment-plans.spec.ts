import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { calculateFinalCost } from '../src/treatment-plans/treatment-plan.schemas.js';
import { testDatabaseUrl } from './test-database.js';

let app: INestApplication;
let prisma: PrismaService;
let clinicA: number;
let clinicB: number;
let patientA: number;
let doctorA: number;
let fillingA: number;
let patientB: number;
let doctorB: number;
let fillingB: number;

const http = () => request(app.getHttpServer());
const as = (clinic: number) => ({ 'X-Clinic-Id': String(clinic) });
const create = (body: object, clinic = clinicA) =>
  http().post('/treatment-plans').set(as(clinic)).send(body);
const list = (page?: number, clinic = clinicA) =>
  http()
    .get(page ? `/treatment-plans?page=${page}` : '/treatment-plans')
    .set(as(clinic));
const get = (id: number | string, clinic = clinicA) =>
  http().get(`/treatment-plans/${id}`).set(as(clinic));
const update = (id: number, body: object, clinic = clinicA) =>
  http().put(`/treatment-plans/${id}`).set(as(clinic)).send(body);

async function seedClinicRecords(clinicId: number, suffix: string) {
  const patient = await prisma.patient.create({
    data: {
      clinicId,
      fullName: `Sara Ali ${suffix}`.trim(),
      phoneCountry: 'PS',
      phoneNumber: suffix === 'B' ? '+970599111222' : '+970599123456',
      dateOfBirth: new Date('1995-01-01'),
      gender: 'Female',
    },
  });
  const doctor = await prisma.doctor.create({
    data: {
      clinicId,
      name: `Dr. Omar ${suffix}`.trim(),
      normalizedName: `dr. omar ${suffix}`.trim().toLowerCase(),
      phoneCountry: 'PS',
      phoneNumber: suffix === 'B' ? '+970599333444' : '+970599654321',
      specialty: 'General',
    },
  });
  const treatment = await prisma.predefinedTreatment.create({
    data: {
      clinicId,
      name: `Dental Filling ${suffix}`.trim(),
      normalizedName: `dental filling ${suffix}`.trim().toLowerCase(),
      description: 'Composite filling',
      price: '120.00',
    },
  });
  return { patientId: patient.id, doctorId: doctor.id, treatmentId: treatment.id };
}

beforeAll(async () => {
  process.env.DATABASE_URL = testDatabaseUrl();
  process.env.NODE_ENV = 'test';
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(async () => {
  if (prisma) {
    await prisma.treatmentPlan.deleteMany();
    await prisma.predefinedTreatment.deleteMany();
    await prisma.doctor.deleteMany();
    await prisma.patient.deleteMany();
    await prisma.clinic.deleteMany();
  }
  await app?.close();
});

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

  const seededA = await seedClinicRecords(clinicA, '');
  patientA = seededA.patientId;
  doctorA = seededA.doctorId;
  fillingA = seededA.treatmentId;

  const seededB = await seedClinicRecords(clinicB, 'B');
  patientB = seededB.patientId;
  doctorB = seededB.doctorId;
  fillingB = seededB.treatmentId;
});

describe('Final cost Round Half Up calculation', () => {
  it('T2 (AC22): subtracts exact discount before rounding Half Up', () => {
    expect(calculateFinalCost('10.10', 5)).toBe('9.60');
    expect(calculateFinalCost('200.00', 0)).toBe('200.00');
    expect(calculateFinalCost('200.00', 50)).toBe('100.00');
    expect(calculateFinalCost('10.01', 50)).toBe('5.01');
  });
});

describe('Create treatment plan', () => {
  it('T1 (AC21): creates plan with blank Description and Discount defaulting to 0%', async () => {
    const res = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
      description: '',
      discountPercent: '',
    }).expect(201);

    expect(res.body.message).toBe('Treatment plan created successfully.');
    expect(res.body.treatmentPlan).toMatchObject({
      patientId: patientA,
      patientName: 'Sara Ali',
      doctorId: doctorA,
      doctorName: 'Dr. Omar',
      treatmentId: fillingA,
      treatmentName: 'Dental Filling',
      description: null,
      fullCost: '120.00',
      discountPercent: 0,
      finalCost: '120.00',
      status: 'Active',
    });
    expect(res.body.treatmentPlan.createdAt).toBeTruthy();
  });

  it('T2 (AC22): creates plan for $10.10 treatment with 5% discount -> $9.60', async () => {
    const pkg = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Consultation Package',
        normalizedName: 'consultation package',
        description: 'Package',
        price: '10.10',
      },
    });

    const res = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: pkg.id,
      discountPercent: 5,
    }).expect(201);

    expect(res.body.treatmentPlan).toMatchObject({
      fullCost: '10.10',
      discountPercent: 5,
      finalCost: '9.60',
    });
  });

  it('T3 (AC23): accepts boundary discount values 0 and 50', async () => {
    const rootCanal = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Root Canal',
        normalizedName: 'root canal',
        description: 'Endodontic',
        price: '200.00',
      },
    });

    const res0 = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: rootCanal.id,
      discountPercent: 0,
    }).expect(201);
    expect(res0.body.treatmentPlan).toMatchObject({ discountPercent: 0, finalCost: '200.00' });

    const res50 = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: rootCanal.id,
      discountPercent: 50,
    }).expect(201);
    expect(res50.body.treatmentPlan).toMatchObject({ discountPercent: 50, finalCost: '100.00' });
  });

  it('T4–T7 (AC24): rejects invalid discounts (-1, 51, 10.5, abc) with M25/M26/M27', async () => {
    const cases = [
      { discount: -1, code: 'M25' },
      { discount: 51, code: 'M26' },
      { discount: 10.5, code: 'M27' },
      { discount: 'abc', code: 'M27' },
    ];

    for (const { discount, code } of cases) {
      const res = await create({
        patientId: patientA,
        doctorId: doctorA,
        treatmentId: fillingA,
        description: 'Upper left tooth',
        discountPercent: discount,
      }).expect(400);
      expect(res.body.code).toBe(code);
    }
    expect(await prisma.treatmentPlan.count()).toBe(0);
  });

  it('T8–T9 (AC25): rejects empty clinic lists (M17/M19/M21) and missing selections (M18/M20/M22)', async () => {
    // T9: records exist, selections missing
    const m18 = await create({ doctorId: doctorA, treatmentId: fillingA }).expect(400);
    expect(m18.body.code).toBe('M18');

    const m20 = await create({ patientId: patientA, treatmentId: fillingA }).expect(400);
    expect(m20.body.code).toBe('M20');

    const m22 = await create({ patientId: patientA, doctorId: doctorA }).expect(400);
    expect(m22.body.code).toBe('M22');

    // T8: empty clinic lists
    const emptyClinic = await prisma.clinic.create({ data: { name: 'Empty Clinic' } });
    const m17 = await create({}, emptyClinic.id).expect(400);
    expect(m17.body.code).toBe('M17');

    const p = await prisma.patient.create({
      data: {
        clinicId: emptyClinic.id,
        fullName: 'Only Patient',
        phoneCountry: 'PS',
        phoneNumber: '+970599000001',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'Male',
      },
    });
    const m19 = await create({ patientId: p.id }, emptyClinic.id).expect(400);
    expect(m19.body.code).toBe('M19');

    const d = await prisma.doctor.create({
      data: {
        clinicId: emptyClinic.id,
        name: 'Only Doctor',
        normalizedName: 'only doctor',
        phoneCountry: 'PS',
        phoneNumber: '+970599000002',
        specialty: 'General',
      },
    });
    const m21 = await create({ patientId: p.id, doctorId: d.id }, emptyClinic.id).expect(400);
    expect(m21.body.code).toBe('M21');
  });

  it('T10–T13 (AC26): rejects cross-clinic and non-existent references with M23', async () => {
    const invalidPayloads = [
      { patientId: patientB, doctorId: doctorA, treatmentId: fillingA },
      { patientId: patientA, doctorId: doctorB, treatmentId: fillingA },
      { patientId: patientA, doctorId: doctorA, treatmentId: fillingB },
      { patientId: 999999, doctorId: doctorA, treatmentId: fillingA },
      { patientId: patientA, doctorId: 999999, treatmentId: fillingA },
      { patientId: patientA, doctorId: doctorA, treatmentId: 999999 },
    ];

    for (const payload of invalidPayloads) {
      const res = await create(payload).expect(400);
      expect(res.body.code).toBe('M23');
    }
    expect(await prisma.treatmentPlan.count()).toBe(0);
  });

  it('T14 (AC27): allows multiple Active plans for the same patient and treatment', async () => {
    const first = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
    }).expect(201);
    const second = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
      description: 'Tooth #14',
    }).expect(201);

    expect(first.body.treatmentPlan.id).not.toBe(second.body.treatmentPlan.id);
    expect(first.body.treatmentPlan.status).toBe('Active');
    expect(second.body.treatmentPlan.status).toBe('Active');
    expect(second.body.message).toBe('Treatment plan created successfully.');
  });

  it('T15, T16 (AC28) & Spec 005 T20 (AC71): preserves Full Cost snapshot and rejects manual Full Cost override with M28', async () => {
    const crown = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Crown',
        normalizedName: 'crown',
        description: 'Porcelain crown',
        price: '300.00',
      },
    });

    const plan1 = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: crown.id,
      discountPercent: 10,
    }).expect(201);
    expect(plan1.body.treatmentPlan).toMatchObject({ fullCost: '300.00', finalCost: '270.00' });

    await http()
      .put(`/treatments/${crown.id}`)
      .set(as(clinicA))
      .send({ name: 'Crown', description: 'Porcelain crown', price: '350.00' })
      .expect(200);

    const fetchedPlan1 = await get(plan1.body.treatmentPlan.id).expect(200);
    expect(fetchedPlan1.body).toMatchObject({ fullCost: '300.00', finalCost: '270.00' });

    const plan2 = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: crown.id,
      discountPercent: 10,
    }).expect(201);
    expect(plan2.body.treatmentPlan).toMatchObject({ fullCost: '350.00', finalCost: '315.00' });

    // T16: manual fullCost override rejected with M28
    const override = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: crown.id,
      fullCost: '250.00',
    }).expect(400);
    expect(override.body.code).toBe('M28');
  });

  it('T17 (AC29): rejects Description exceeding 1,000 characters with M24', async () => {
    const res = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
      description: 'a'.repeat(1001),
    }).expect(400);
    expect(res.body.code).toBe('M24');
  });
});

describe('View treatment plans', () => {
  it('T18 (AC30): lists only clinic plans ordered newest first with 10 per page', async () => {
    const base = new Date('2026-12-01T10:00:00.000Z').getTime();
    for (let i = 1; i <= 12; i++) {
      await prisma.treatmentPlan.create({
        data: {
          clinicId: clinicA,
          patientId: patientA,
          doctorId: doctorA,
          treatmentId: fillingA,
          fullCost: '120.00',
          finalCost: '120.00',
          createdAt: new Date(base + i * 60_000),
        },
      });
    }
    for (let i = 1; i <= 3; i++) {
      await prisma.treatmentPlan.create({
        data: {
          clinicId: clinicB,
          patientId: patientB,
          doctorId: doctorB,
          treatmentId: fillingB,
          fullCost: '120.00',
          finalCost: '120.00',
          createdAt: new Date(base + i * 60_000),
        },
      });
    }

    const page1 = await list(1).expect(200);
    expect(page1.body.total).toBe(12);
    expect(page1.body.totalPages).toBe(2);
    expect(page1.body.items).toHaveLength(10);
    expect(Object.keys(page1.body.items[0]).sort()).toEqual([
      'createdAt',
      'doctorName',
      'id',
      'patientName',
      'status',
    ]);
    expect(
      new Date(page1.body.items[0].createdAt).getTime(),
    ).toBeGreaterThan(new Date(page1.body.items[9].createdAt).getTime());

    const page2 = await list(2).expect(200);
    expect(page2.body.items).toHaveLength(2);
  });

  it('T19 (AC31): returns empty list without error when clinic has 0 plans', async () => {
    const res = await list().expect(200);
    expect(res.body).toEqual({
      items: [],
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
  });

  it('AC32 (core fields only): returns all 9 core fields on Details View', async () => {
    const created = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
    }).expect(201);

    const details = await get(created.body.treatmentPlan.id).expect(200);
    expect(details.body).toMatchObject({
      patientName: 'Sara Ali',
      doctorName: 'Dr. Omar',
      treatmentName: 'Dental Filling',
      description: null,
      fullCost: '120.00',
      discountPercent: 0,
      finalCost: '120.00',
      status: 'Active',
    });
    expect(details.body.createdAt).toBeTruthy();
  });

  it('T21–T22 (AC33): rejects non-existent (M39) and cross-clinic (M40) plan access', async () => {
    const notFound = await get(999999).expect(404);
    expect(notFound.body.code).toBe('M39');

    const planB = await create(
      { patientId: patientB, doctorId: doctorB, treatmentId: fillingB },
      clinicB,
    ).expect(201);
    const forbidden = await get(planB.body.treatmentPlan.id, clinicA).expect(403);
    expect(forbidden.body.code).toBe('M40');
  });
});

describe('Update treatment plan', () => {
  it('T23 (AC34): changing Treatment recalculates Full Cost and Final Cost with M36', async () => {
    const rootCanal = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Root Canal',
        normalizedName: 'root canal',
        description: 'Endodontic',
        price: '250.00',
      },
    });
    const created = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
      discountPercent: 20,
    }).expect(201);
    const id = created.body.treatmentPlan.id;

    const updated = await update(id, {
      treatmentId: rootCanal.id,
      discountPercent: 20,
      description: '',
    }).expect(200);

    expect(updated.body.message).toBe('Treatment plan updated successfully.');
    expect(updated.body.treatmentPlan).toMatchObject({
      treatmentId: rootCanal.id,
      fullCost: '250.00',
      discountPercent: 20,
      finalCost: '200.00',
    });
  });

  it('T24–T28 (AC35): updates Discount with Round Half Up and rejects invalid discounts', async () => {
    const pkg = await prisma.predefinedTreatment.create({
      data: {
        clinicId: clinicA,
        name: 'Consultation Package',
        normalizedName: 'consultation package',
        description: 'Pkg',
        price: '10.10',
      },
    });
    const created = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: pkg.id,
      discountPercent: 0,
    }).expect(201);
    const id = created.body.treatmentPlan.id;

    const valid = await update(id, {
      treatmentId: pkg.id,
      discountPercent: 5,
      description: '',
    }).expect(200);
    expect(valid.body.treatmentPlan.finalCost).toBe('9.60');
    expect(valid.body.message).toBe('Treatment plan updated successfully.');

    for (const [discount, code] of [
      [-1, 'M25'],
      [51, 'M26'],
      [10.5, 'M27'],
      ['abc', 'M27'],
    ] as const) {
      const res = await update(id, {
        treatmentId: pkg.id,
        discountPercent: discount,
      }).expect(400);
      expect(res.body.code).toBe(code);
    }
  });

  it('T31 (AC37): rejects changing immutable Patient, Responsible Doctor, or Created At with M32', async () => {
    const otherPatient = await prisma.patient.create({
      data: {
        clinicId: clinicA,
        fullName: 'Ali Hassan',
        phoneCountry: 'PS',
        phoneNumber: '+970599888777',
        dateOfBirth: new Date('1992-05-05'),
        gender: 'Male',
      },
    });
    const otherDoctor = await prisma.doctor.create({
      data: {
        clinicId: clinicA,
        name: 'Dr. Lina',
        normalizedName: 'dr. lina',
        phoneCountry: 'PS',
        phoneNumber: '+970599777666',
        specialty: 'Ortho',
      },
    });

    const created = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
    }).expect(201);
    const id = created.body.treatmentPlan.id;

    for (const override of [
      { patientId: otherPatient.id },
      { doctorId: otherDoctor.id },
      { createdAt: '2026-12-10T10:00:00.000Z' },
    ]) {
      const res = await update(id, {
        treatmentId: fillingA,
        discountPercent: 0,
        ...override,
      }).expect(400);
      expect(res.body.code).toBe('M32');
    }
  });

  it('T32 (AC38): rejects editing Cancelled (M34) or Completed (M35) plans', async () => {
    const cancelled = await prisma.treatmentPlan.create({
      data: {
        clinicId: clinicA,
        patientId: patientA,
        doctorId: doctorA,
        treatmentId: fillingA,
        fullCost: '120.00',
        finalCost: '120.00',
        status: 'Cancelled',
      },
    });
    const completed = await prisma.treatmentPlan.create({
      data: {
        clinicId: clinicA,
        patientId: patientA,
        doctorId: doctorA,
        treatmentId: fillingA,
        fullCost: '120.00',
        finalCost: '120.00',
        status: 'Completed',
      },
    });

    const resCancelled = await update(cancelled.id, {
      treatmentId: fillingA,
      description: 'Edit attempt',
    }).expect(409);
    expect(resCancelled.body.code).toBe('M34');

    const resCompleted = await update(completed.id, {
      treatmentId: fillingA,
      description: 'Edit attempt',
    }).expect(409);
    expect(resCompleted.body.code).toBe('M35');
  });

  it('T33–T37 (AC39): rejects empty treatment (M22), cross-clinic/non-existent treatment (M23), oversized description (M24), manual fullCost (M28), and manual Completed status (M29)', async () => {
    const created = await create({
      patientId: patientA,
      doctorId: doctorA,
      treatmentId: fillingA,
    }).expect(201);
    const id = created.body.treatmentPlan.id;

    const m22 = await update(id, { treatmentId: '' }).expect(400);
    expect(m22.body.code).toBe('M22');

    const m23a = await update(id, { treatmentId: fillingB }).expect(400);
    expect(m23a.body.code).toBe('M23');

    const m23b = await update(id, { treatmentId: 999999 }).expect(400);
    expect(m23b.body.code).toBe('M23');

    const m24 = await update(id, {
      treatmentId: fillingA,
      description: 'x'.repeat(1001),
    }).expect(400);
    expect(m24.body.code).toBe('M24');

    const m28 = await update(id, {
      treatmentId: fillingA,
      fullCost: '50.00',
    }).expect(400);
    expect(m28.body.code).toBe('M28');

    const m29 = await update(id, {
      treatmentId: fillingA,
      status: 'Completed',
    }).expect(400);
    expect(m29.body.code).toBe('M29');
  });
});
