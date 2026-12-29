import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { AppModule } from '../server/app.module.js';
import { DATABASE, openDatabase } from '../server/database.js';

// The real app and the real sample data, on a fresh in-memory database each time.
let app: INestApplication;
const api = () => request(app.getHttpServer());

beforeEach(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DATABASE)
    .useValue(openDatabase(':memory:'))
    .compile();
  app = module.createNestApplication();
  await app.init();
});
afterEach(() => app.close());

it('marks the sample orders late or at risk', async () => {
  const { body } = await api().get('/api/orders').expect(200);
  const withRisk = (risk: string) =>
    body.orders.filter((o: { risk: string }) => o.risk === risk).map((o: { reference: string }) => o.reference).sort();
  expect(body.orders).toHaveLength(12);
  expect(withRisk('LATE')).toEqual(['PT-1001', 'PT-1009', 'PT-1010', 'PT-1012']);
  expect(withRisk('AT_RISK')).toEqual(['PT-1002', 'PT-1003', 'PT-1007', 'PT-1008']);
});

it('moves an order once, even when the same request arrives twice', async () => {
  const move = { to: 'DOCS_CHECKED', by: 'Ravi' };
  await api().post('/api/orders/PT-1003/move').send(move).expect(200);
  await api().post('/api/orders/PT-1003/move').send(move).expect(409);

  const { body } = await api().get('/api/orders/PT-1003');
  expect(body.stage).toBe('DOCS_CHECKED');
  expect(body.history).toHaveLength(1);
  expect(body.history[0]).toMatchObject({ changedBy: 'Ravi', fromStage: 'RECEIVED', toStage: 'DOCS_CHECKED' });
});

it('rejects bad requests and leaves the order alone', async () => {
  await api().post('/api/orders/PT-1003/move').send({ to: 'DELIVERED', by: 'Ravi' }).expect(409);
  await api().post('/api/orders/PT-1003/move').send({ to: 'DOCS_CHECKED', by: ' ' }).expect(400);
  await api().post('/api/orders/PT-1003/move').send({ to: 'LOST', by: 'Ravi' }).expect(400);
  await api().post('/api/orders/PT-1003/hold').send({ reason: '', by: 'Ravi' }).expect(400);
  await api().post('/api/orders/PT-1003/resume').send({ by: 'Ravi' }).expect(409);
  await api().post('/api/orders/PT-1005/hold').send({ reason: 'x', by: 'Ravi' }).expect(409);
  await api().post('/api/orders/PT-9999/move').send({ to: 'DOCS_CHECKED', by: 'Ravi' }).expect(404);

  const { body } = await api().get('/api/orders/PT-1003');
  expect(body).toMatchObject({ stage: 'RECEIVED', history: [] });
});

it('takes a sample order off hold, back to the stage it left', async () => {
  const { body } = await api().post('/api/orders/PT-1009/resume').send({ by: 'Ravi' }).expect(200);
  expect(body).toMatchObject({ stage: 'DOCS_CHECKED', heldFrom: null });
});

it('finds a customer order despite untidy capitals and spaces', async () => {
  const { body } = await api().post('/api/status').send({ reference: ' pt-1003', email: 'MEI.tanaka@example.com ' }).expect(200);
  expect(body.headline).toBe('We have your order');
});

it('shows a customer only the agreed fields, never the hold reason', async () => {
  const { body, text } = await api().post('/api/status').send({ reference: 'PT-1004', email: 'lucas.pereira@example.com' }).expect(200);
  expect(Object.keys(body).sort()).toEqual(['detail', 'headline', 'reference', 'service', 'stepsDone', 'timing', 'totalSteps']);
  expect(text).not.toContain('Passport scan');
});

it('gives the same answer for a wrong email and an unknown reference', async () => {
  const wrongEmail = await api().post('/api/status').send({ reference: 'PT-1003', email: 'someone@example.com' }).expect(404);
  const unknown = await api().post('/api/status').send({ reference: 'PT-9999', email: 'someone@example.com' }).expect(404);
  expect(wrongEmail.body).toEqual(unknown.body);
});
