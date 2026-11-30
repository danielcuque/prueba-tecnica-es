/**
 * Soporte: asignar una nueva contraseña a un usuario que la olvidó.
 * Uso: npm run user:reset-password -- <usuario> <nuevaContraseña>
 *
 * Reemplaza el requisito de "leer la contraseña desde la base de datos":
 * las contraseñas se guardan con hash bcrypt y no se pueden recuperar.
 */
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppConfigModule } from '../config/config';
import { loadEnv } from '../config/load-env';
import { DatabaseModule } from '../database/database.module';
import { UsersModule } from './users.module';
import { UsersService } from './users.service';

@Module({ imports: [AppConfigModule, DatabaseModule, UsersModule] })
class ResetPasswordCliModule {}

async function main() {
  loadEnv();
  const [username, password] = process.argv.slice(2);
  if (!username || !password || password.length < 8) {
    console.error(
      'Uso: npm run user:reset-password -- <usuario> <nuevaContraseña (mín. 8)>',
    );
    process.exit(1);
  }
  const app = await NestFactory.createApplicationContext(
    ResetPasswordCliModule,
    {
      logger: ['error', 'warn'],
    },
  );
  try {
    const ok = await app.get(UsersService).resetPassword(username, password);
    console.log(
      ok
        ? `Contraseña actualizada para ${username}`
        : `El usuario ${username} no existe`,
    );
    if (!ok) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

void main();
