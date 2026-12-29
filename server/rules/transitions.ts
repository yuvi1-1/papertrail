import { STAGES, type Order, type Stage } from './order.js';

/** Thrown when a change would break the rules. The API turns it into a 409. */
export class RuleError extends Error {}

export function nextStage(order: Order): Stage | null {
  if (order.stage === 'ON_HOLD' || order.stage === 'DELIVERED') return null;
  return STAGES[STAGES.indexOf(order.stage) + 1];
}

/**
 * The caller names the stage it wants instead of saying "next". If two people
 * click the same button, the second request asks for a stage the order is
 * already in and is rejected, so the order can't skip a stage by accident.
 */
export function moveTo(order: Order, to: Stage, today: string): Order {
  if (order.stage === 'ON_HOLD') throw new RuleError('This order is on hold. Take it off hold first.');
  if (order.stage === 'DELIVERED') throw new RuleError('This order is already delivered.');
  const next = nextStage(order);
  if (to !== next) {
    throw new RuleError(`This order is at ${order.stage}, so it can only move to ${next}, not ${to}.`);
  }
  return { ...order, stage: to, stageSince: today };
}

export function putOnHold(order: Order, reason: string, today: string): Order {
  if (order.stage === 'ON_HOLD') throw new RuleError('This order is already on hold.');
  if (order.stage === 'DELIVERED') throw new RuleError("A delivered order can't go on hold.");
  if (!reason.trim()) throw new RuleError('A reason is required to put an order on hold.');
  return { ...order, stage: 'ON_HOLD', stageSince: today, heldFrom: order.stage, holdReason: reason.trim() };
}

export function takeOffHold(order: Order, today: string): Order {
  if (order.stage !== 'ON_HOLD' || !order.heldFrom) throw new RuleError('This order is not on hold.');
  return { ...order, stage: order.heldFrom, stageSince: today, heldFrom: null, holdReason: null };
}
