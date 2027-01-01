// Creates a user from the terminal. It is how the first administrator is born:
//
//   npm run user:create
//   USER_PASSWORD=... npm run user:create -- --name Ana --email ana@example.com --role admin
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { parseArgs } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';
import { Prisma, PrismaClient } from './generated/prisma/client.js';
import { newUser } from './modules/auth/auth.schemas.js';
import { hashPassword } from './modules/auth/password.js';
import { env } from './shared/env.js';

const { values } = parseArgs({
  options: { name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string' } },
});

async function ask(question: string, { hidden = false, fallback = '' } = {}) {
  if (!process.stdin.isTTY) return fallback;
  process.stdout.write(question);
  // The terminal repeats what is typed. For the password, it writes nothing.
  const output = hidden ? new Writable({ write: (_chunk, _encoding, done) => done() }) : process.stdout;
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  const answer = await prompt.question(hidden ? '' : question);
  prompt.close();
  if (hidden) process.stdout.write('\n');
  return answer || fallback;
}

const result = newUser.safeParse({
  name: values.name ?? (await ask('Nome: ')),
  email: values.email ?? (await ask('E-mail: ')),
  role: values.role ?? (await ask('Papel (admin, operator ou viewer) [admin]: ', { fallback: 'admin' })),
  password: process.env.USER_PASSWORD ?? (await ask('Senha: ', { hidden: true })),
});
if (!result.success) {
  console.error(`Dados inválidos:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

const { password, ...data } = result.data;
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
try {
  await prisma.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
  console.log(`Usuário ${data.email} criado como ${data.role}.`);
} catch (error) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) throw error;
  console.error(`Já existe um usuário com o e-mail ${data.email}.`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
