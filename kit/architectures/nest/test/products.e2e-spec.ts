import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
// dp:no-auth| import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/shared/prisma.service.js';
import { signIn } from './session.js'; // dp:auth

describe('products', () => {
  let app: INestApplication;
  let http: Awaited<ReturnType<typeof signIn>>; // dp:auth
  // dp:no-auth| let http: ReturnType<typeof request>;
  const create = (name: string, price = '10.50') => http.post('/api/products').send({ name, price });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = setupApp(module.createNestApplication());
    await app.init();
    http = await signIn(app, 'operator'); // dp:auth
    // dp:no-auth| http = request(app.getHttpServer());
  });
  beforeEach(() => app.get(PrismaService).product.deleteMany());
  afterAll(() => app.close());

  it('creates a product and finds it by part of the name', async () => {
    await create('Café').expect(201);
    await create('Chá').expect(201);
    const { body } = await http.get('/api/products').query({ search: 'CAFE' }).expect(200);
    expect(body).toMatchObject({ page: 1, pageSize: 20, total: 1, items: [{ name: 'Café', price: '10.50', active: true }] });
    expect(body.items[0]).not.toHaveProperty('sortName');
  });

  it('explains which field is invalid', async () => {
    const { body } = await create('', '1,5').expect(422).expect('content-type', /application\/problem\+json/);
    expect(body.errors.map((e: { field: string }) => e.field)).toEqual(['name', 'price']);
  });

  it('refuses two products with the same name, even at the same time', async () => {
    const [a, b] = await Promise.all([create('Café'), create('Café')]);
    expect(new Set([a.status, b.status])).toEqual(new Set([201, 409]));
  });

  it('updates only what was sent', async () => {
    const { body: product } = await create('Café');
    const { body } = await http.patch(`/api/products/${product.id}`).send({ price: '12' }).expect(200);
    expect(body).toMatchObject({ name: 'Café', price: '12.00' });
  });

  it('finds a product by its new name after an update', async () => {
    const { body: product } = await create('Café');
    await http.patch(`/api/products/${product.id}`).send({ name: 'Água', active: false }).expect(200);
    const { body } = await http.get('/api/products').query({ search: 'agua', active: 'false' }).expect(200);
    expect(body.total).toBe(1);
  });

  it('deletes', async () => {
    const { body: product } = await create('Café');
    await http.delete(`/api/products/${product.id}`).expect(204);
    await http.get(`/api/products/${product.id}`).expect(404);
  });
});
