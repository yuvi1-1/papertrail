import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { today } from '../clock.js';
import { STAGES } from '../rules/order.js';
import { OrdersService } from './orders.service.js';

const by = z.string('Enter your name.').trim().min(1, 'Enter your name.').max(100);
const moveBody = z.object({ by, to: z.enum(STAGES) });
const holdBody = z.object({ by, reason: z.string('Enter a reason.').trim().min(1, 'Enter a reason.').max(500) });
const resumeBody = z.object({ by });

@Controller('api/orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list() {
    return { today: today(), orders: this.orders.list() };
  }

  // Must come before ':reference', or Nest would look for an order called "today".
  @Get('today')
  todaysPicks() {
    return this.orders.todaysPicks();
  }

  @Get(':reference')
  get(@Param('reference') reference: string) {
    return this.orders.get(reference);
  }

  @Post(':reference/move')
  @HttpCode(200)
  move(@Param('reference') reference: string, @Body({ schema: moveBody }) body: z.infer<typeof moveBody>) {
    return this.orders.move(reference, body.to, body.by);
  }

  @Post(':reference/hold')
  @HttpCode(200)
  hold(@Param('reference') reference: string, @Body({ schema: holdBody }) body: z.infer<typeof holdBody>) {
    return this.orders.hold(reference, body.reason, body.by);
  }

  @Post(':reference/resume')
  @HttpCode(200)
  resume(@Param('reference') reference: string, @Body({ schema: resumeBody }) body: z.infer<typeof resumeBody>) {
    return this.orders.resume(reference, body.by);
  }
}
