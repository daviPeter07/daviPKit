# NestJS with Prisma

Use Prisma 7. Prisma 8 is a new product with another API and no `@prisma/client`. Change only if the user asks for it, and ignore the update notice that the commands print.

```sh
npm i @prisma/client@7 @prisma/adapter-pg@7
npm i -D prisma@7 @testcontainers/postgresql
npx prisma init --datasource-provider postgresql --output ../src/generated/prisma --no-skills
npm pkg set scripts.postinstall="prisma generate" scripts.db:migrate="prisma migrate dev"
```

`init` creates `prisma/schema.prisma` and `prisma7.config.ts`. Make sure `.gitignore` has `.env` and `/src/generated`.

`.env` and `.env.example`:

```
DATABASE_URL=postgresql://app:app@localhost:5432/app
```

In `src/shared/env.ts`, add to the schema:

```ts
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
```

`src/shared/prisma.service.ts`, with `PrismaModule` imported in `AppModule`:

```ts
import { Global, Injectable, Module, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import { env } from './env.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
  }

  onModuleDestroy() {
    return this.$disconnect();
  }
}

@Global()
@Module({ providers: [PrismaService], exports: [PrismaService] })
export class PrismaModule {}
```

## Models

```prisma
model Product {
  id        String   @id @default(uuid(7)) @db.Uuid
  name      String
  price     Decimal  @db.Decimal(14, 2)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(3)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(3)

  @@index([name, id])
  @@map("products")
}
```

- Always write `@db.Timestamptz(3)`. Without it, Prisma creates a column with no time zone.
- Prisma does not write `CHECK`. Create the migration with `--create-only`, add the constraint to the SQL, and then apply it.
- `Decimal` turns `10.50` into `"10.5"` in JSON. Format money with `price.toFixed(2)` in the response.

```sh
npx prisma migrate dev --name create_products
npx prisma generate   # also after each change of the schema
```

In production, the command is `npx prisma migrate deploy`.

## Tests

`test/database.ts`:

```ts
import { execSync } from 'node:child_process';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

// Runs once before the e2e tests: a disposable database, never the development one.
export default async function setup() {
  const container = await new PostgreSqlContainer('postgres:18-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
  return () => container.stop();
}
```

In `vitest.config.e2e.ts`, inside `test`:

```ts
    globalSetup: './test/database.ts',
```

Each test file deletes its data in `beforeEach`.
