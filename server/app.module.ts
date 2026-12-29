import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { DB_FILE } from './config.js';
import { DATABASE, openDatabase } from './database.js';
import { OrdersController } from './orders/orders.controller.js';
import { OrdersService } from './orders/orders.service.js';
import { RuleErrorFilter } from './rule-error.filter.js';
import { StatusController } from './status/status.controller.js';

@Module({
  controllers: [OrdersController, StatusController],
  providers: [
    OrdersService,
    { provide: DATABASE, useFactory: () => openDatabase(DB_FILE) },
    // Checks each request body against the schema given to @Body().
    { provide: APP_PIPE, useFactory: () => new StandardSchemaValidationPipe() },
    { provide: APP_FILTER, useClass: RuleErrorFilter },
  ],
})
export class AppModule {}
