import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantContext } from '@skillswap/contracts';

export const IS_PUBLIC_KEY = 'isPublic';
export const SKIP_TENANT_CHECK = 'skipTenantCheck';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const skipTenant = this.reflector.getAllAndOverride<boolean>(SKIP_TENANT_CHECK, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic || skipTenant) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const session = request.session || request.user;

    // Reject if not authenticated
    if (!session || !session.userId) {
      throw new UnauthorizedException('Authentication session required');
    }

    // Never trust client-supplied tenant headers or body parameters
    const institutionId = session.institutionId;
    if (!institutionId) {
      throw new ForbiddenException('Active institution membership required for this operation');
    }

    const tenantContext: TenantContext = {
      institutionId,
      userId: session.userId,
      membershipId: session.membershipId,
      role: session.role || 'STUDENT',
    };

    request.tenantContext = tenantContext;
    return true;
  }
}
