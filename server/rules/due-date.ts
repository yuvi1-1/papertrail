import { TARGET_WORKING_DAYS, type Order } from './order.js';
import { addWorkingDays } from './working-days.js';

const AT_RISK_WORKING_DAYS = 2;

export type Risk = 'LATE' | 'AT_RISK' | 'ON_TRACK';

export function dueDate(order: Pick<Order, 'service' | 'receivedOn'>): string {
  return addWorkingDays(order.receivedOn, TARGET_WORKING_DAYS[order.service]);
}

/** Orders on hold still count: the customer is waiting whatever the reason. */
export function riskOf(order: Order, today: string): Risk {
  const due = dueDate(order);
  if (order.stage === 'DELIVERED') return 'ON_TRACK';
  if (due < today) return 'LATE';
  if (due <= addWorkingDays(today, AT_RISK_WORKING_DAYS)) return 'AT_RISK';
  return 'ON_TRACK';
}
