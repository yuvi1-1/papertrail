import { describe, expect, it } from 'vitest';
import { dueDate, riskOf } from '../server/rules/due-date.js';
import { workingDaysBetween } from '../server/rules/working-days.js';
import { TODAY, makeOrder } from './helpers.js';

describe('dueDate', () => {
  it('starts counting on the next working day and skips weekends', () => {
    // Received Friday: Mon, Tue, Wed
    expect(dueDate({ service: 'FINGERPRINT', receivedOn: '2027-01-08' })).toBe('2027-01-13');
  });

  it('treats an order received on a Saturday like one received on the Friday', () => {
    const saturday = dueDate({ service: 'POLICE_CERT', receivedOn: '2027-01-02' });
    expect(saturday).toBe('2027-01-15');
    expect(saturday).toBe(dueDate({ service: 'POLICE_CERT', receivedOn: '2027-01-01' }));
  });

  it('counts public holidays as normal days, across the new year', () => {
    expect(dueDate({ service: 'APOSTILLE', receivedOn: '2026-12-31' })).toBe('2027-01-11');
  });
});

describe('riskOf', () => {
  // Fingerprinting takes 3 working days, so receivedOn sets the due date.
  it.each([
    ['2027-01-05', '2027-01-08', 'LATE'],
    ['2027-01-06', '2027-01-11', 'AT_RISK'], // due today is not late yet
    ['2027-01-08', '2027-01-13', 'AT_RISK'], // 2 working days away
    ['2027-01-11', '2027-01-14', 'ON_TRACK'], // 3 working days away
  ])('received %s, due %s: %s', (receivedOn, due, risk) => {
    const order = makeOrder({ service: 'FINGERPRINT', receivedOn });
    expect(dueDate(order)).toBe(due);
    expect(riskOf(order, TODAY)).toBe(risk);
  });

  it('looks past the weekend when counting 2 working days', () => {
    const order = makeOrder({ service: 'FINGERPRINT', receivedOn: '2027-01-07' }); // due Tue 12th
    expect(riskOf(order, '2027-01-08')).toBe('AT_RISK'); // Friday
  });

  it('never marks a delivered order late, but does mark a held one', () => {
    const old = { receivedOn: '2026-12-01' };
    expect(riskOf(makeOrder({ ...old, stage: 'DELIVERED' }), TODAY)).toBe('ON_TRACK');
    expect(riskOf(makeOrder({ ...old, stage: 'ON_HOLD', heldFrom: 'RECEIVED' }), TODAY)).toBe('LATE');
  });
});

it('workingDaysBetween is negative for past dates and ignores weekends', () => {
  expect(workingDaysBetween('2027-01-08', '2027-01-11')).toBe(1);
  expect(workingDaysBetween('2027-01-11', '2027-01-07')).toBe(-2);
  expect(workingDaysBetween(TODAY, TODAY)).toBe(0);
});
