import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { Role } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/modules/auth/password.js';
import { PrismaService } from '../src/shared/prisma.service.js';

export const PASSWORD = 'correct horse battery';

export async function createUser(app: INestApplication, role: Role) {
  return app.get(PrismaService).user.create({
    data: { name: role, email: `${role}-${randomUUID()}@example.com`, role, passwordHash: await hashPassword(PASSWORD) },
  });
}

/** An HTTP client with a session of a new user with this role. */
export async function signIn(app: INestApplication, role: Role) {
  const agent = request.agent(app.getHttpServer());
  const { email } = await createUser(app, role);
  await agent.post('/api/auth/login').send({ email, password: PASSWORD }).expect(200);
  return agent;
}
