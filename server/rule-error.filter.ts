import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { RuleError } from './rules/transitions.js';

/** Turns a broken rule into a 409 Conflict, so the rules don't need to know about HTTP. */
@Catch(RuleError)
export class RuleErrorFilter implements ExceptionFilter {
  catch(error: RuleError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    response.status(409).json({ statusCode: 409, message: error.message });
  }
}
