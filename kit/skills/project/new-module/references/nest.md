# Example of a module in NestJS

`src/modules/products/`, registered in `AppModule`. Shows create, list and get. Adapt the names and the fields.

`products.schemas.ts`:

```ts
import { z } from 'zod';

export const createProduct = z.object({
  name: z.string().trim().min(1).max(120),
  price: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, 'Use a value such as "10.50"'),
});
export type CreateProduct = z.infer<typeof createProduct>;

export const listProducts = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
});
export type ListProducts = z.infer<typeof listProducts>;
```

`products.service.ts`:

```ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../shared/prisma.service.js';
import type { Product } from '../../generated/prisma/client.js';
import type { CreateProduct, ListProducts } from './products.schemas.js';

// Decimal turns 10.50 into "10.5" in JSON, so money is always formatted here.
const toResponse = ({ price, ...product }: Product) => ({ ...product, price: price.toFixed(2) });

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateProduct) {
    return toResponse(await this.prisma.product.create({ data }));
  }

  async list({ page, pageSize, search }: ListProducts) {
    const where = search ? { name: { contains: search, mode: 'insensitive' as const } } : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items: items.map(toResponse), page, pageSize, total };
  }

  async get(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    return toResponse(product);
  }
}
```

`products.controller.ts`:

```ts
import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { type CreateProduct, createProduct, type ListProducts, listProducts } from './products.schemas.js';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Post()
  create(@Body({ schema: createProduct }) body: CreateProduct) {
    return this.products.create(body);
  }

  @Get()
  list(@Query({ schema: listProducts }) query: ListProducts) {
    return this.products.list(query);
  }

  @Get(':id')
  get(@Param('id', { schema: z.uuid() }) id: string) {
    return this.products.get(id);
  }
}
```

`products.module.ts` declares the controller and the service.

In a project created with `dp new` and login, each route also says who may use it, such as `@Allow('products:read')`. Add the permissions of the new module to `src/modules/auth/permissions.ts` and give them to the roles.

## Duplicates

Prisma throws the code `P2002` when a `UNIQUE` is broken:

```ts
import { Prisma } from '../../generated/prisma/client.js';

try {
  return await this.prisma.product.create({ data });
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new ConflictException('There is already a product with this name');
  }
  throw error;
}
```

## Test

`test/products.e2e-spec.ts`:

```ts
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/shared/prisma.service.js';

describe('products', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setupApp(module.createNestApplication());
    await app.init();
  });
  beforeEach(() => app.get(PrismaService).product.deleteMany());
  afterAll(() => app.close());

  it('reports that it is healthy', () => request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' }));

  it('creates a product and finds it by name', async () => {
    const created = await request(app.getHttpServer()).post('/api/products').send({ name: 'Coffee', price: '10.50' });
    expect(created.status).toBe(201);
    const list = await request(app.getHttpServer()).get('/api/products?search=cof');
    expect(list.body).toMatchObject({ page: 1, pageSize: 20, total: 1, items: [{ name: 'Coffee', price: '10.50' }] });
  });

  it('explains which field is invalid', async () => {
    const res = await request(app.getHttpServer()).post('/api/products').send({ name: '', price: '1' });
    expect(res.status).toBe(422);
    expect(res.type).toBe('application/problem+json');
    expect(res.body.errors[0].field).toBe('name');
  });

  it('answers 404 for an unknown product', () =>
    request(app.getHttpServer()).get('/api/products/01890a5d-ac96-774b-bcce-b302099a8057').expect(404));
  it('limits the page size', () => request(app.getHttpServer()).get('/api/products?pageSize=1000').expect(422));
});
```
