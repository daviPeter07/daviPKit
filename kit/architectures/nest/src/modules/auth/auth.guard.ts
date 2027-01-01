import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService, SESSION_COOKIE } from './auth.service.js';
import { ACCESS, type Access, PERMISSIONS, type SignedInRequest } from './permissions.js';

/** Runs before every route. */
@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const access = this.reflector.getAllAndOverride<Access | undefined>(ACCESS, [context.getHandler(), context.getClass()]);
    if (access?.to === 'everyone') return true;

    const request = context.switchToHttp().getRequest<SignedInRequest>();
    const user = await this.auth.findUser(request.cookies[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('Entre para continuar');
    request.user = user;

    if (!access) {
      this.logger.error(`${context.getClass().name}.${context.getHandler().name} has no @Public, @SignedIn or @Allow`);
    } else if (access.to === 'signed-in' || PERMISSIONS[user.role].includes(access.to)) {
      return true;
    }
    throw new ForbiddenException('Você não tem permissão para fazer isso');
  }
}
