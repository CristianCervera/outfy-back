import { t } from '@nestjs/i18n';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IS_PUBLIC_KEY, ROLES_KEY } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { User } from '../users/user.entity.js';

interface JwtPayload {
  sub: string;
}

/**
 * Global guard: every route needs a valid bearer token unless marked @Public().
 * The user is reloaded on each request so that deactivation, deletion or a role
 * change made by an admin takes effect immediately.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: User;
    }>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException(t('errors.missingToken'));
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException(t('errors.invalidToken'));
    }

    const user = await this.users.findOneBy({ id: payload.sub });
    if (!user || !user.active) {
      throw new UnauthorizedException(t('errors.userUnavailable'));
    }
    request.user = user;

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      targets,
    );
    if (roles?.length && !roles.includes(user.role)) {
      throw new ForbiddenException(t('errors.forbidden'));
    }
    return true;
  }
}
