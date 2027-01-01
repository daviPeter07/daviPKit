import { z } from 'zod';
import { MAX_PASSWORD, MIN_PASSWORD } from './password.js';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Informe um e-mail válido'));

export const login = z.object({
  email,
  password: z.string().min(1, 'Informe a senha').max(MAX_PASSWORD),
});
export type Login = z.infer<typeof login>;

export const newUser = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(120),
  email,
  role: z.enum(['admin', 'operator', 'viewer']),
  password: z.string().min(MIN_PASSWORD, `A senha precisa de pelo menos ${MIN_PASSWORD} caracteres`).max(MAX_PASSWORD),
});
