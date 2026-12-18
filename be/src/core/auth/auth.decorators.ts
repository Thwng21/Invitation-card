import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { UserRole } from '../../generated/prisma/enums.js';

export const IS_PUBLIC = 'auth:public';
export const ROLES = 'auth:roles';

/** Route needs no authentication (default is: authentication required). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Route needs one of these roles (role hierarchy applies: SUPER_ADMIN ⊇ ADMIN ⊇ DESIGNER ⊇ CUSTOMER). */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

export type AuthUser = { id: string; role: UserRole; email: string };

/** The authenticated user, set by AuthGuard. On @Public routes it may be undefined. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser | undefined => {
  return ctx.switchToHttp().getRequest<{ user?: AuthUser }>().user;
});

export const ROLE_RANK: Record<UserRole, number> = { CUSTOMER: 0, DESIGNER: 1, ADMIN: 2, SUPER_ADMIN: 3 };

export function hasRole(user: AuthUser, roles: UserRole[]): boolean {
  return roles.some((r) => ROLE_RANK[user.role] >= ROLE_RANK[r]);
}
