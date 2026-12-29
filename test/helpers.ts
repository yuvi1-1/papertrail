import type { Order } from '../server/rules/order.js';

export const TODAY = '2027-01-11'; // a Monday

export function makeOrder(changes: Partial<Order> = {}): Order {
  return {
    reference: 'PT-1',
    customerName: 'Test Person',
    email: 'test@example.com',
    service: 'POLICE_CERT',
    receivedOn: '2027-01-08',
    stage: 'RECEIVED',
    stageSince: '2027-01-08',
    neededBy: null,
    heldFrom: null,
    holdReason: null,
    ...changes,
  };
}
