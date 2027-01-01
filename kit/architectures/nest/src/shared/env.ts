import 'dotenv/config';
import { z } from 'zod';

// Validation messages reach the screen, so they are in Portuguese.
z.config(z.locales.ptBR());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3001),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const result = schema.safeParse(process.env);
if (!result.success) {
  console.error(`Variáveis de ambiente inválidas:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

export const env = result.data;
