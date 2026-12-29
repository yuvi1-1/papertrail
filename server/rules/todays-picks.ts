import { dueDate } from './due-date.js';
import { STAGES, type Order } from './order.js';
import { workingDaysBetween } from './working-days.js';

export const PICKS_PER_DAY = 10;
/** How long a submitted or held order may sit before it's worth chasing. */
export const CHASE_AFTER_WORKING_DAYS = 3;

export interface Pick {
  order: Order;
  /** What to do next, in plain words. */
  action: string;
  /** The earlier of our due date and the date the customer needs it. */
  deadline: string;
  /** Working days until the deadline. Negative means it has passed. */
  daysLeft: number;
}

const ACTIONS: Record<Order['stage'], string> = {
  RECEIVED: 'Check the documents',
  DOCS_CHECKED: 'Submit the application',
  SUBMITTED: 'Chase the issuing office',
  ISSUED: 'Deliver the document',
  ON_HOLD: 'Chase what is holding it up',
  DELIVERED: 'Nothing',
};

/**
 * Answers "which 10 should I pick?":
 *  1. Leave out orders where she can't do anything useful today.
 *  2. Put the closest deadline first, most overdue at the top.
 *  3. On a tie, take the order nearest to delivery, because it is quickest to finish.
 */
export function pickForToday(orders: Order[], today: string): Pick[] {
  return orders
    .filter((order) => canActToday(order, today))
    .map((order) => toPick(order, today))
    .sort(
      (a, b) =>
        a.daysLeft - b.daysLeft ||
        stepsLeft(a.order) - stepsLeft(b.order) ||
        a.order.receivedOn.localeCompare(b.order.receivedOn) ||
        a.order.reference.localeCompare(b.order.reference),
    )
    .slice(0, PICKS_PER_DAY);
}

function canActToday(order: Order, today: string): boolean {
  if (order.stage === 'DELIVERED') return false;
  const waitingOnSomeoneElse = order.stage === 'SUBMITTED' || order.stage === 'ON_HOLD';
  return !waitingOnSomeoneElse || workingDaysBetween(order.stageSince, today) >= CHASE_AFTER_WORKING_DAYS;
}

function toPick(order: Order, today: string): Pick {
  const due = dueDate(order);
  const deadline = order.neededBy && order.neededBy < due ? order.neededBy : due;
  return { order, action: ACTIONS[order.stage], deadline, daysLeft: workingDaysBetween(today, deadline) };
}

function stepsLeft(order: Order): number {
  const stage = order.stage === 'ON_HOLD' ? order.heldFrom! : order.stage;
  return STAGES.length - 1 - STAGES.indexOf(stage);
}
