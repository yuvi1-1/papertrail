import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseOrders } from '../server/import.js';
import { pickForToday } from '../server/rules/todays-picks.js';
import { TODAY, makeOrder } from './helpers.js';

const pick = (...orders: ReturnType<typeof makeOrder>[]) => pickForToday(orders, TODAY).map((p) => p.order.reference);

it("uses the customer's date when it is earlier than ours", () => {
  const ours = makeOrder({ reference: 'OURS', receivedOn: '2027-01-04' }); // due 18 Jan
  const theirs = makeOrder({ reference: 'THEIRS', neededBy: '2027-01-14' }); // due 22 Jan
  expect(pick(ours, theirs)).toEqual(['THEIRS', 'OURS']);
});

it("doesn't let a relaxed customer date hide our own due date", () => {
  const [first] = pickForToday([makeOrder({ neededBy: '2027-03-01' })], TODAY);
  expect(first.deadline).toBe('2027-01-22');
});

it('leaves out delivered orders and ones too recent to chase', () => {
  const delivered = makeOrder({ reference: 'DONE', stage: 'DELIVERED' });
  const fresh = makeOrder({ reference: 'FRESH', stage: 'SUBMITTED', stageSince: '2027-01-07' }); // 2 working days
  const stuck = makeOrder({ reference: 'STUCK', stage: 'SUBMITTED', stageSince: '2027-01-06' }); // 3 working days
  expect(pick(delivered, fresh, stuck)).toEqual(['STUCK']);
});

it('breaks a tie with the order nearest to delivery', () => {
  expect(pick(makeOrder({ reference: 'A' }), makeOrder({ reference: 'B', stage: 'ISSUED' }))).toEqual(['B', 'A']);
});

it('never picks more than 10', () => {
  expect(pick(...Array.from({ length: 40 }, (_, i) => makeOrder({ reference: `PT-${i}` })))).toHaveLength(10);
});

it('gives a sensible order for the sample data', () => {
  const orders = parseOrders(JSON.parse(readFileSync('data/orders.json', 'utf8')));
  expect(pick(...orders)).toEqual([
    'PT-1009', 'PT-1001', 'PT-1010', 'PT-1012', 'PT-1002',
    'PT-1003', 'PT-1007', 'PT-1008', 'PT-1011', 'PT-1004',
  ]);
});
