import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * Modelo físico del catálogo.
 *
 * Categoría 1 ── N SubCategoría 1 ── N Producto
 *
 * El producto solo referencia su SubCategoría; la Categoría se deriva de ella.
 * Así es imposible que un producto quede con una Categoría que no corresponde
 * a su SubCategoría (la regla de negocio la garantiza el modelo).
 */
export const categories = pgTable('categories', {
  code: varchar('code', { length: 20 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
});

export const subCategories = pgTable(
  'sub_categories',
  {
    code: varchar('code', { length: 20 }).primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    categoryCode: varchar('category_code', { length: 20 })
      .notNull()
      .references(() => categories.code, { onDelete: 'restrict' }),
  },
  (t) => [index('sub_categories_category_code_idx').on(t.categoryCode)],
);

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    /** Id del archivo de origen. NO es único en el CSV (el Id 50 aparece dos veces). */
    sourceId: integer('source_id'),
    /**
     * UPC-A de 12 dígitos. Se guarda como texto de longitud fija y no como número:
     * un UPC puede empezar con 0 (ej. 010433218194) y como número perdería ese dígito.
     * El índice único (B-tree) hace la búsqueda por UPC igual de rápida.
     */
    upcCode: varchar('upc_code', { length: 12 })
      .notNull()
      .unique('products_upc_code_key'),
    upcDescription: varchar('upc_description', { length: 255 })
      .notNull()
      .default(''),
    subCategoryCode: varchar('sub_category_code', { length: 20 })
      .notNull()
      .references(() => subCategories.code, { onDelete: 'restrict' }),
    dateAdded: timestamp('date_added', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    updatedDate: timestamp('updated_date', {
      withTimezone: true,
      mode: 'date',
    }).notNull(),
    addedBy: varchar('added_by', { length: 255 }).notNull(),
    modifiedBy: varchar('modified_by', { length: 255 }).notNull(),
  },
  (t) => [
    check('products_upc_code_format_chk', sql`${t.upcCode} ~ '^[0-9]{12}$'`),
    check('products_dates_chk', sql`${t.updatedDate} >= ${t.dateAdded}`),
    index('products_sub_category_code_idx').on(t.subCategoryCode),
  ],
);

export const userRole = pgEnum('user_role', ['admin', 'manager']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 255 })
    .notNull()
    .unique('users_username_key'),
  /** Hash bcrypt. La contraseña en claro nunca se guarda. */
  passwordHash: text('password_hash').notNull(),
  role: userRole('role').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
    .notNull()
    .defaultNow(),
});

/**
 * Bitácora de la última carga del CSV: una fila por cada registro del archivo,
 * con su contenido original, el resultado y el motivo. Así ningún registro
 * del archivo oficial se pierde, aunque no pueda entrar al catálogo.
 */
export const importRows = pgTable('import_rows', {
  id: serial('id').primaryKey(),
  lineNumber: integer('line_number').notNull(),
  sourceId: varchar('source_id', { length: 50 }),
  upcCode: varchar('upc_code', { length: 50 }),
  status: varchar('status', { length: 20 }).notNull(),
  reasonCode: varchar('reason_code', { length: 50 }),
  reason: text('reason'),
  raw: text('raw').notNull(),
  importedAt: timestamp('imported_at', { withTimezone: true, mode: 'date' })
    .notNull()
    .defaultNow(),
});

export type ProductRow = typeof products.$inferSelect;
export type NewProductRow = typeof products.$inferInsert;
export type UserRow = typeof users.$inferSelect;
export type Role = (typeof userRole.enumValues)[number];
