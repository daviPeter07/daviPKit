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
