import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { Role, User } from '../../generated/prisma/client.js';

// Add the permissions of each new module here, and give them to the roles.
const ALL = ['products:read', 'products:write'] as const;
export type Permission = (typeof ALL)[number];

export const PERMISSIONS: Record<Role, readonly Permission[]> = {
  admin: ALL,
  operator: ['products:read', 'products:write'],
  viewer: ['products:read'],
};

export const ACCESS = 'access';
export type Access = { to: 'everyone' } | { to: 'signed-in' } | { to: Permission };

// Every route says who may use it. One that says nothing is refused.

/** Anyone, with no login. */
export const Public = () => SetMetadata(ACCESS, { to: 'everyone' } satisfies Access);
/** Anyone with a session. */
export const SignedIn = () => SetMetadata(ACCESS, { to: 'signed-in' } satisfies Access);
/** Only who has the permission. */
export const Allow = (permission: Permission) => SetMetadata(ACCESS, { to: permission } satisfies Access);

export type SignedInRequest = Request & { user: User };

/** The user of the request: `list(@CurrentUser() user: User)`. */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<SignedInRequest>().user,
);
