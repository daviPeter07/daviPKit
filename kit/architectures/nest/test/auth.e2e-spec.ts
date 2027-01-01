import { Controller, Get, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import { PrismaService } from '../src/shared/prisma.service.js';
import { createUser, PASSWORD, signIn } from './session.js';

@Controller('forgotten')
class ForgottenController {
  @Get()
  read() {
    return 'secret';
  }
}

describe('auth', () => {
  let app: INestApplication;
  const api = () => request(app.getHttpServer());
  const login = (email: string, password = PASSWORD) => api().post('/api/auth/login').send({ email, password });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule], controllers: [ForgottenController] }).compile();
    app = setupApp(module.createNestApplication());
    await app.init();
  });
  afterAll(() => app.close());

  it('refuses a route that forgot to say who may use it, even to an administrator', async () => {
    const admin = await signIn(app, 'admin');
    await admin.get('/api/forgotten').expect(403);
  });

  it('lets a viewer read and not change', async () => {
    const viewer = await signIn(app, 'viewer');
    await viewer.get('/api/products').expect(200);
    await viewer.post('/api/products').send({ name: 'Café', price: '1' }).expect(403);
  });

  it('ends the session of a user who is deactivated', async () => {
    const { id, email } = await createUser(app, 'admin');
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
    await app.get(PrismaService).user.update({ where: { id }, data: { active: false } });
    await agent.get('/api/auth/me').expect(401);
    await login(email).expect(401);
  });

  it('refuses an expired session', async () => {
    const { id, email } = await createUser(app, 'admin');
    const agent = request.agent(app.getHttpServer());
    await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
    await app.get(PrismaService).session.updateMany({ where: { userId: id }, data: { expiresAt: new Date(0) } });
    await agent.get('/api/auth/me').expect(401);
  });

  it('does not keep the token or the password in the database', async () => {
    const { id, email } = await createUser(app, 'admin');
    const response = await login(email).expect(200);
    const token = /session=([^;]+)/.exec(response.headers['set-cookie'][0])![1];
    const user = await app.get(PrismaService).user.findUniqueOrThrow({ where: { id }, include: { sessions: true } });
    expect(JSON.stringify(user)).not.toContain(token);
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(JSON.stringify(response.body)).not.toContain('argon2');
  });

  it('allows a new attempt after the wait, and a login clears the count', async () => {
    const { email } = await createUser(app, 'admin');
    for (let i = 0; i < 5; i++) await login(email, 'wrong').expect(401);
    await login(email).expect(429);
    await app.get(PrismaService).loginAttempt.update({ where: { email }, data: { expiresAt: new Date(0) } });
    await login(email).expect(200);
    for (let i = 0; i < 5; i++) await login(email, 'wrong').expect(401);
  });
});
