import { Body, Controller, HttpCode, Inject, NotFoundException, Post } from '@nestjs/common';
import { z } from 'zod';
import { today } from '../clock.js';
import { DATABASE, type Db } from '../database.js';
import { normaliseEmail, normaliseReference } from '../import.js';
import type { Order } from '../rules/order.js';
import { toCustomerStatus } from './customer-status.js';

const lookupBody = z.object({
  reference: z.string().transform(normaliseReference),
  email: z.string().transform(normaliseEmail),
});

@Controller('api/status')
export class StatusController {
  constructor(@Inject(DATABASE) private readonly db: Db) {}

  // POST rather than GET, so the email address stays out of URLs and server logs.
  @Post()
  @HttpCode(200)
  lookup(@Body({ schema: lookupBody }) { reference, email }: z.infer<typeof lookupBody>) {
    const order = this.db.prepare('SELECT * FROM orders WHERE reference = ? AND email = ?').get(reference, email);
    // Same answer whichever part is wrong, so nobody can test which references exist.
    if (!order) throw new NotFoundException("We couldn't find an order with that reference and email. Check both and try again.");
    return toCustomerStatus(order as Order, today());
  }
}
