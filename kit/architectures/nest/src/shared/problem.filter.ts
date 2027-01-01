import { type ArgumentsHost, Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';

export type FieldError = { field: string; message: string };

export class ValidationException extends HttpException {
  constructor(readonly errors: FieldError[]) {
    super('Dados inválidos', HttpStatus.UNPROCESSABLE_ENTITY);
  }
}

// Every error leaves the API as application/problem+json (RFC 9457).
@Catch()
export class ProblemFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  override catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const known = exception instanceof HttpException;
    const status = known ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    if (!known) this.logger.error(exception instanceof Error ? exception.stack : exception);

    response.status(status).type('application/problem+json').json({
      title: HttpStatus[status],
      status,
      detail: known ? exception.message : 'Erro inesperado',
      ...(exception instanceof ValidationException && { errors: exception.errors }),
    });
  }
}
