import { createHash, randomBytes } from 'node:crypto';
import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import type { User } from '../../generated/prisma/client.js';
import { PrismaService } from '../../shared/prisma.service.js';
import type { Login } from './auth.schemas.js';
import { checkPassword } from './password.js';
import { PERMISSIONS } from './permissions.js';

export const SESSION_COOKIE = 'session';
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const ATTEMPTS_MINUTES = 15;

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

/** What the client may know about the user. Never send the whole record. */
export const toProfile = ({ id, name, email, role }: User) => ({ id, name, email, role, permissions: PERMISSIONS[role] });

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async login({ email, password }: Login) {
    await this.countAttempt(email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const valid = await checkPassword(user?.passwordHash, password);
    // One message for every case, so that it does not tell which e-mails exist.
    if (!user || !valid || !user.active) throw new UnauthorizedException('E-mail ou senha incorretos');

    const token = randomBytes(32).toString('base64url');
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.loginAttempt.deleteMany({ where: { OR: [{ email }, { expiresAt: { lt: now } }] } }),
      this.prisma.session.deleteMany({ where: { expiresAt: { lt: now } } }),
      this.prisma.session.create({
        data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(now.getTime() + SESSION_MS) },
      }),
    ]);
    return { user, token };
  }

  async logout(token: unknown) {
    if (typeof token === 'string') await this.prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }

  async findUser(token: unknown): Promise<User | null> {
    if (typeof token !== 'string') return null;
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: sha256(token), expiresAt: { gt: new Date() }, user: { active: true } },
      include: { user: true },
    });
    return session?.user ?? null;
  }

  // Counts before it checks the password, in one statement, so that many
  // requests at the same time do not get extra attempts. By e-mail and not by
  // IP, because behind the web server every user has the same IP.
  private async countAttempt(email: string) {
    const [attempt] = await this.prisma.$queryRaw<{ count: number; seconds: number }[]>`
      INSERT INTO login_attempts AS a (email, count, expires_at)
      VALUES (${email}, 1, now() + make_interval(mins => ${ATTEMPTS_MINUTES}::int))
      ON CONFLICT (email) DO UPDATE SET
        count = CASE WHEN a.expires_at < now() THEN 1 ELSE a.count + 1 END,
        expires_at = CASE WHEN a.expires_at < now() THEN excluded.expires_at ELSE a.expires_at END
      RETURNING count, ceil(extract(epoch FROM expires_at - now()))::int AS seconds`;
    if (attempt.count > MAX_ATTEMPTS) {
      throw new TooManyAttempts(attempt.seconds);
    }
  }
}

export class TooManyAttempts extends HttpException {
  constructor(readonly retryAfter: number) {
    const minutes = Math.ceil(retryAfter / 60);
    super(
      `Muitas tentativas. Espere ${minutes} ${minutes === 1 ? 'minuto' : 'minutos'} e tente de novo`,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
