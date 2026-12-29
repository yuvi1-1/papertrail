import { dueDate, riskOf, type Risk } from '../rules/due-date.js';
import type { Order, Stage, Status } from '../rules/order.js';
import type { Pick } from '../rules/todays-picks.js';
import { nextStage } from '../rules/transitions.js';

/** An order plus everything the operations pages need that isn't stored. */
export interface OrderView extends Order {
  dueDate: string;
  risk: Risk;
  nextStage: Stage | null;
  possibleDuplicates: string[];
}

export interface HistoryEntry {
  id: number;
  changedAt: string;
  changedBy: string;
  fromStage: Status;
  toStage: Status;
  reason: string | null;
}

export interface TodaysPicks {
  today: string;
  openOrders: number;
  picks: (Pick & { order: OrderView })[];
}

export function toOrderView(order: Order, allOrders: Order[], today: string): OrderView {
  return {
    ...order,
    dueDate: dueDate(order),
    risk: riskOf(order, today),
    nextStage: nextStage(order),
    possibleDuplicates: allOrders.filter((other) => looksLikeDuplicate(order, other)).map((other) => other.reference),
  };
}

function looksLikeDuplicate(a: Order, b: Order): boolean {
  return (
    a.reference !== b.reference &&
    a.email === b.email &&
    a.service === b.service &&
    a.receivedOn === b.receivedOn
  );
}
