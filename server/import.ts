import { z } from 'zod';
import { STAGES, type Order } from './rules/order.js';

export const normaliseEmail = (email: string) => email.trim().toLowerCase();
export const normaliseReference = (reference: string) => reference.trim().toUpperCase();

const orderSchema = z
  .object({
    reference: z.string().min(1).transform(normaliseReference),
    customerName: z.string().trim().min(1),
    email: z.string().transform(normaliseEmail).pipe(z.email()),
    service: z.enum(['POLICE_CERT', 'APOSTILLE', 'FINGERPRINT']),
    receivedOn: z.iso.date(),
    stage: z.enum([...STAGES, 'ON_HOLD']),
    stageSince: z.iso.date(),
    neededBy: z.iso.date().nullable(),
    heldFrom: z.enum(STAGES).exclude(['DELIVERED']).nullable(),
    // Can be missing on old held orders. The app requires it for new holds.
    holdReason: z.string().trim().nullable(),
  })
  .refine((order) => (order.stage === 'ON_HOLD') === (order.heldFrom !== null), {
    message: 'heldFrom must be set for on-hold orders, and only for those',
  });

/** Cleans what is safe to clean and throws on anything the app can't make sense of. */
export function parseOrders(data: unknown): Order[] {
  return z.array(orderSchema).parse(data);
}
