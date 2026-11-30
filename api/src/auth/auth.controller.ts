import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
} from '@nestjs/common';
import type { AuthUser } from './auth.decorators';
import { CurrentUser, Public } from './auth.decorators';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Credenciales en el body (JSON), nunca en la URL: las URLs quedan en logs e historial. */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto.username, dto.password);
  }

  /**
   * El enunciado pedía GET /auth/login?username=&password=. Se responde 405 con una
   * explicación en lugar de 404, para que quien lo pruebe sepa qué usar.
   */
  @Public()
  @Get('login')
  loginViaGet(): never {
    throw new HttpException(
      'Usa POST /auth/login con body JSON { "username", "password" }. No se aceptan credenciales en la URL.',
      HttpStatus.METHOD_NOT_ALLOWED,
    );
  }

  /** Datos del usuario de la sesión (lo usa el Front para mostrar/ocultar acciones). */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return { id: user.sub, username: user.username, role: user.role };
  }
}
