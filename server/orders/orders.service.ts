import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { now, today } from '../clock.js';
import { DATABASE, type Db } from '../database.js';
import type { Order, Stage } from '../rules/order.js';
import { pickForToday } from '../rules/todays-picks.js';
import { moveTo, putOnHold, takeOffHold } from '../rules/transitions.js';
import { toOrderView, type HistoryEntry, type OrderView, type TodaysPicks } from './order-view.js';

@Injectable()
export class OrdersService {
  constructor(@Inject(DATABASE) private readonly db: Db) {}

  list(): OrderView[] {
    const orders = this.allOrders();
    return orders
      .map((order) => toOrderView(order, orders, today()))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.reference.localeCompare(b.reference));
  }

  todaysPicks(): TodaysPicks {
    const orders = this.allOrders();
    const picks = pickForToday(orders, today());
    return {
      today: today(),
      openOrders: orders.filter((order) => order.stage !== 'DELIVERED').length,
      picks: picks.map((pick) => ({ ...pick, order: toOrderView(pick.order, orders, today()) })),
    };
  }

  get(reference: string): OrderView & { history: HistoryEntry[] } {
    const history = this.db
      .prepare('SELECT * FROM history WHERE reference = ? ORDER BY id DESC')
      .all(reference) as HistoryEntry[];
    return { ...toOrderView(this.find(reference), this.allOrders(), today()), history };
  }

  move(reference: string, to: Stage, by: string) {
    return this.change(reference, by, (order) => moveTo(order, to, today()));
  }

  hold(reference: string, reason: string, by: string) {
    return this.change(reference, by, (order) => putOnHold(order, reason, today()));
  }

  resume(reference: string, by: string) {
    return this.change(reference, by, (order) => takeOffHold(order, today()));
  }

  /**
   * Every change goes through here. The order and its history entry are saved
   * in one transaction, so there is never a change without a record of it.
   */
  private change(reference: string, by: string, applyRule: (order: Order) => Order) {
    this.db
      .transaction(() => {
        const before = this.find(reference);
        const after = applyRule(before); // throws RuleError if the change isn't allowed
        this.db
          .prepare(
            `UPDATE orders
             SET stage = @stage, stageSince = @stageSince, heldFrom = @heldFrom, holdReason = @holdReason
             WHERE reference = @reference`,
          )
          .run(after);
        this.db
          .prepare(
            `INSERT INTO history (reference, changedAt, changedBy, fromStage, toStage, reason)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(reference, now(), by, before.stage, after.stage, after.holdReason);
      })
      .immediate();
    return this.get(reference);
  }

  private find(reference: string): Order {
    const order = this.db.prepare('SELECT * FROM orders WHERE reference = ?').get(reference);
    if (!order) throw new NotFoundException(`There is no order ${reference}.`);
    return order as Order;
  }

  private allOrders(): Order[] {
    return this.db.prepare('SELECT * FROM orders').all() as Order[];
  }
}
