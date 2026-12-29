import { expect, it } from 'vitest';
import { STAGES } from '../server/rules/order.js';
import { RuleError, moveTo, putOnHold, takeOffHold } from '../server/rules/transitions.js';
import { TODAY, makeOrder } from './helpers.js';

it('walks through all five stages in order', () => {
  let order = makeOrder();
  for (const stage of STAGES.slice(1)) order = moveTo(order, stage, TODAY);
  expect(order.stage).toBe('DELIVERED');
  expect(order.stageSince).toBe(TODAY);
});

it('rejects skipping, repeating and going back', () => {
  const order = makeOrder({ stage: 'DOCS_CHECKED' });
  for (const stage of ['ISSUED', 'DOCS_CHECKED', 'RECEIVED'] as const) {
    expect(() => moveTo(order, stage, TODAY)).toThrow(RuleError);
  }
});

it('returns to the stage it left when the hold ends', () => {
  const held = putOnHold(makeOrder({ stage: 'SUBMITTED' }), ' Fee unpaid ', TODAY);
  expect(held).toMatchObject({ stage: 'ON_HOLD', heldFrom: 'SUBMITTED', holdReason: 'Fee unpaid' });
  expect(takeOffHold(held, TODAY)).toMatchObject({ stage: 'SUBMITTED', heldFrom: null, holdReason: null });
});

it('rejects holds and moves that make no sense', () => {
  const held = makeOrder({ stage: 'ON_HOLD', heldFrom: 'RECEIVED' });
  const delivered = makeOrder({ stage: 'DELIVERED' });
  expect(() => putOnHold(makeOrder(), '   ', TODAY)).toThrow(/reason/);
  expect(() => putOnHold(held, 'again', TODAY)).toThrow(RuleError);
  expect(() => putOnHold(delivered, 'too late', TODAY)).toThrow(RuleError);
  expect(() => moveTo(held, 'DOCS_CHECKED', TODAY)).toThrow(/on hold/);
  expect(() => moveTo(delivered, 'DELIVERED', TODAY)).toThrow(RuleError);
  expect(() => takeOffHold(makeOrder(), TODAY)).toThrow(RuleError);
});
