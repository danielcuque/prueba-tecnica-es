import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import {
  AuthenticatedRequest,
  AuthUser,
  IS_PUBLIC_KEY,
} from '../auth.decorators';

/**
 * Guard global: todo endpoint exige `Authorization: Bearer <token>` salvo los @Public.
 * - El token se valida con el secreto de la API (nunca con uno enviado por el cliente).
 * - Solo se acepta HS256 (evita ataques de `alg: none` o confusión de algoritmo).
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearer(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException(
        'Falta el token de acceso (header Authorization: Bearer <token>)',
      );
    }

    try {
      const payload = await this.jwt.verifyAsync<AuthUser>(token, {
        algorithms: ['HS256'],
      });
      request.user = {
        sub: payload.sub,
        username: payload.username,
        role: payload.role,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }
  }
}

export function extractBearer(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}
