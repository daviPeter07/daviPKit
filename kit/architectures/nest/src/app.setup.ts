import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import cookieParser from 'cookie-parser'; // dp:auth
import { ProblemFilter, ValidationException } from './shared/problem.filter.js';

// Shared by main.ts and the e2e tests, so that both run the same app.
export function setupApp(app: INestApplication) {
  app.setGlobalPrefix('api', { exclude: ['health'] });
  app.use(cookieParser()); // dp:auth
  app.useGlobalFilters(new ProblemFilter(app.get(HttpAdapterHost).httpAdapter));
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) =>
        new ValidationException(
          issues.map((issue) => ({
            field: (issue.path ?? []).map((p) => String(typeof p === 'object' ? p.key : p)).join('.'),
            message: issue.message,
          })),
        ),
    }),
  );
  app.enableShutdownHooks();
  return app;
}
