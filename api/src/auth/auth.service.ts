import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { hashSync } from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthUser } from './auth.decorators';

/**
 * Hash bcrypt de relleno: si el usuario no existe igual se ejecuta una comparación,
 * para que el tiempo de respuesta no revele qué usuarios existen.
 */
const DUMMY_HASH = hashSync('usuario-inexistente', 10);

/** Mismo mensaje para usuario inexistente y contraseña incorrecta (evita enumeración). */
export const INVALID_CREDENTIALS = 'Usuario o contraseña incorrectos';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  async login(
    username: string,
    password: string,
  ): Promise<{ accessToken: string }> {
    const user = await this.users.findByUsername(username);
    const valid = await this.users.verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_HASH,
    );
    if (!user || !valid) throw new UnauthorizedException(INVALID_CREDENTIALS);

    const payload: AuthUser = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    // Algoritmo (HS256), secreto y expiración se configuran en AuthModule.
    return { accessToken: await this.jwt.signAsync(payload) };
  }
}
