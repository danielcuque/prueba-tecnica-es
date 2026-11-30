import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { compareSync, hashSync } from 'bcryptjs';
import type { Role, UserRow } from '../database/schema';
import type { UsersService } from '../users/users.service';
import {
  AuthenticatedRequest,
  AuthUser,
  IS_PUBLIC_KEY,
  ROLES_KEY,
} from './auth.decorators';
import { AuthService, INVALID_CREDENTIALS } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

const SECRET = 'secreto-de-pruebas-con-al-menos-32-caracteres';
const jwt = new JwtService({
  secret: SECRET,
  signOptions: { algorithm: 'HS256', expiresIn: '1h' },
  verifyOptions: { algorithms: ['HS256'] },
});

const adminRow: UserRow = {
  id: 1,
  username: 'admin@prueba.local',
  passwordHash: hashSync('Admin123!', 4),
  role: 'admin',
  createdAt: new Date(),
};

function usersStub(user?: UserRow): UsersService {
  return {
    findByUsername: jest.fn().mockResolvedValue(user),
    verifyPassword: jest.fn((plain: string, hash: string) =>
      Promise.resolve(compareSync(plain, hash)),
    ),
  } as unknown as UsersService;
}

function httpContext(
  req: Partial<AuthenticatedRequest>,
  metadata: Record<string, unknown> = {},
): { ctx: ExecutionContext; reflector: Reflector } {
  const ctx = {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => () => undefined,
    getClass: () => class {},
  } as unknown as ExecutionContext;
  const reflector = {
    getAllAndOverride: (key: string) => metadata[key],
  } as unknown as Reflector;
  return { ctx, reflector };
}

describe('AuthService.login', () => {
  it('devuelve un JWT HS256 que incluye el rol y expira', async () => {
    const service = new AuthService(usersStub(adminRow), jwt);
    const { accessToken } = await service.login(
      'admin@prueba.local',
      'Admin123!',
    );

    const [header] = accessToken.split('.');
    expect(
      JSON.parse(Buffer.from(header, 'base64url').toString()),
    ).toMatchObject({
      alg: 'HS256',
    });
    const payload = jwt.verify<AuthUser & { exp: number }>(accessToken);
    expect(payload).toMatchObject({
      username: 'admin@prueba.local',
      role: 'admin',
    });
    expect(payload.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('responde 401 genérico si la contraseña es incorrecta', async () => {
    const service = new AuthService(usersStub(adminRow), jwt);
    await expect(service.login('admin@prueba.local', 'mala')).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS),
    );
  });

  it('responde el mismo 401 si el usuario no existe (no revela qué usuarios existen)', async () => {
    const users = usersStub(undefined);
    const verifyPassword = jest.spyOn(users, 'verifyPassword');
    const service = new AuthService(users, jwt);
    await expect(service.login('nadie@prueba.local', 'x')).rejects.toThrow(
      new UnauthorizedException(INVALID_CREDENTIALS),
    );
    // Igual se compara contra un hash de relleno (tiempo de respuesta similar).
    expect(verifyPassword).toHaveBeenCalled();
  });
});

describe('JwtAuthGuard', () => {
  const run = (authorization?: string, metadata = {}) => {
    const req: Partial<AuthenticatedRequest> = { headers: { authorization } };
    const { ctx, reflector } = httpContext(req, metadata);
    return { req, result: new JwtAuthGuard(jwt, reflector).canActivate(ctx) };
  };

  it('deja pasar endpoints públicos sin token', async () => {
    await expect(
      run(undefined, { [IS_PUBLIC_KEY]: true }).result,
    ).resolves.toBe(true);
  });

  it('responde 401 sin token', async () => {
    await expect(run().result).rejects.toThrow(UnauthorizedException);
  });

  it('responde 401 con un token firmado con otro secreto', async () => {
    const forged = new JwtService({ secret: 'otro-secreto' }).sign({
      sub: 1,
      username: 'x',
      role: 'admin',
    });
    await expect(run(`Bearer ${forged}`).result).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('responde 401 con un token sin firma (alg: none)', async () => {
    const enc = (o: object) =>
      Buffer.from(JSON.stringify(o)).toString('base64url');
    const unsigned = `${enc({ alg: 'none', typ: 'JWT' })}.${enc({ sub: 1, role: 'admin' })}.`;
    await expect(run(`Bearer ${unsigned}`).result).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('acepta un token válido y adjunta el usuario a la petición', async () => {
    const token = jwt.sign({
      sub: 2,
      username: 'manager@prueba.local',
      role: 'manager',
    });
    const { req, result } = run(`Bearer ${token}`);
    await expect(result).resolves.toBe(true);
    expect(req.user).toEqual({
      sub: 2,
      username: 'manager@prueba.local',
      role: 'manager',
    });
  });
});

describe('RolesGuard', () => {
  const check = (role: Role | undefined, required?: Role[]) => {
    const req: Partial<AuthenticatedRequest> = {
      user: role ? { sub: 1, username: 'u', role } : undefined,
    };
    const { ctx, reflector } = httpContext(req, { [ROLES_KEY]: required });
    return () => new RolesGuard(reflector).canActivate(ctx);
  };

  it('permite a manager las consultas (sin @Roles)', () => {
    expect(check('manager')()).toBe(true);
  });

  it('responde 403 si manager intenta crear, editar o eliminar', () => {
    expect(check('manager', ['admin'])).toThrow(ForbiddenException);
  });

  it('permite a admin las operaciones de escritura', () => {
    expect(check('admin', ['admin'])()).toBe(true);
  });
});
