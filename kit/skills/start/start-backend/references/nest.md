# NestJS

## Create

```sh
npx @nestjs/cli@latest new api --directory apps/api --package-manager npm --strict --skip-git
cd apps/api
npm i zod dotenv
```

NestJS 12 is ESM: relative imports end in `.js`, and tests run on Vitest. `AGENTS.md`, `CLAUDE.md` and the skills it writes describe the version, so keep them.

With `--skip-git` there is no `.gitignore`. Create one before the first commit:

```
node_modules
dist
coverage
.env
*.tsbuildinfo
```

**Remove NestJS Observe** unless the user asks for it. It is a commercial monitoring service that needs an account:

```sh
npm uninstall @nestjs/observe @nestjs/mau
npm pkg delete scripts.deploy
```

Also remove it from `app.module.ts` and `main.ts`, and delete its section from `AGENTS.md`. Then delete the sample `app.controller.ts`, its test and `app.service.ts`.

## Files

`src/shared/env.ts`. Import `env` instead of reading `process.env`:

```ts
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().default(3001),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
```

`src/shared/problem.filter.ts`:

```ts
import { type ArgumentsHost, Catch, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';

export type FieldError = { field: string; message: string };

export class ValidationException extends HttpException {
  constructor(readonly errors: FieldError[]) {
    super('Invalid data', HttpStatus.UNPROCESSABLE_ENTITY);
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
      detail: known ? exception.message : 'Unexpected error',
      ...(exception instanceof ValidationException && { errors: exception.errors }),
    });
  }
}
```

`src/app.setup.ts`:

```ts
import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { ProblemFilter, ValidationException } from './shared/problem.filter.js';

// Shared by main.ts and the e2e tests, so that both run the same app.
export function setupApp(app: INestApplication) {
  app.setGlobalPrefix('api', { exclude: ['health'] });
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
```

`src/main.ts`:

```ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { env } from './shared/env.js';

const app = setupApp(await NestFactory.create(AppModule));
await app.listen(env.PORT);
```

`src/health.controller.ts`, registered in `AppModule`:

```ts
import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok' };
  }
}
```

## Validation

Write Zod schemas and pass them to the decorators. The global pipe checks them and turns failures into 422:

```ts
@Post()
create(@Body({ schema: createProduct }) body: CreateProduct) {}

@Get(':id')
get(@Param('id', { schema: z.uuid() }) id: string) {}
```

## Test

`test/app.e2e-spec.ts`:

```ts
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';

describe('app', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setupApp(module.createNestApplication());
    await app.init();
  });
  afterAll(() => app.close());

  it('reports that it is healthy', () =>
    request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' }));

  it('answers unknown routes as a problem', () =>
    request(app.getHttpServer())
      .get('/api/unknown')
      .expect(404)
      .expect('content-type', /application\/problem\+json/));
});
```

## Check

```sh
npm run lint && npm run build && npm run test:e2e
npm run start:dev   # http://localhost:3001/health
```
