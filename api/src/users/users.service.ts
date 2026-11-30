import { Inject, Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import { Role, UserRow, users } from '../database/schema';

const BCRYPT_ROUNDS = 10;

/** Usuarios que crea la carga inicial (credenciales de prueba definidas en el enunciado). */
export const DEFAULT_USERS: ReadonlyArray<{
  username: string;
  password: string;
  role: Role;
}> = [
  { username: 'admin@prueba.local', password: 'Admin123!', role: 'admin' },
  {
    username: 'manager@prueba.local',
    password: 'Manager123!',
    role: 'manager',
  },
];

@Injectable()
export class UsersService {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  async findByUsername(username: string): Promise<UserRow | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.username, username.trim().toLowerCase()))
      .limit(1);
    return user;
  }

  verifyPassword(plain: string, passwordHash: string): Promise<boolean> {
    return compare(plain, passwordHash);
  }

  hashPassword(plain: string): Promise<string> {
    return hash(plain, BCRYPT_ROUNDS);
  }

  /** Idempotente: si el usuario ya existe no se modifica (ni su contraseña). */
  async seedDefaultUsers(db: Pick<Database, 'insert'> = this.db) {
    const rows = await Promise.all(
      DEFAULT_USERS.map(async (u) => ({
        username: u.username,
        role: u.role,
        passwordHash: await this.hashPassword(u.password),
      })),
    );
    const inserted = await db
      .insert(users)
      .values(rows)
      .onConflictDoNothing({ target: users.username })
      .returning({ username: users.username });
    return { inserted: inserted.length, total: DEFAULT_USERS.length };
  }

  /**
   * Alternativa segura a "leer la contraseña desde la BD": soporte asigna una nueva.
   * Uso: npm run user:reset-password -- <usuario> <nuevaContraseña>
   */
  async resetPassword(username: string, newPassword: string): Promise<boolean> {
    const updated = await this.db
      .update(users)
      .set({ passwordHash: await this.hashPassword(newPassword) })
      .where(eq(users.username, username.trim().toLowerCase()))
      .returning({ id: users.id });
    return updated.length > 0;
  }
}
