import { hash, verify } from '@node-rs/argon2';

export const MIN_PASSWORD = 12;
export const MAX_PASSWORD = 128;

// The defaults of the library are Argon2id with the parameters that OWASP recommends.
export const hashPassword = (password: string) => hash(password);

const nobody = hash('no user has this password');

/** Takes the same time whether the user exists or not, so that the time does not tell. */
export async function checkPassword(passwordHash: string | undefined, password: string) {
  const matches = await verify(passwordHash ?? (await nobody), password);
  return matches && passwordHash !== undefined;
}
