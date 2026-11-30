import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import {
  categories,
  NewProductRow,
  products,
  subCategories,
} from '../database/schema';

/** Producto con su categoría (derivada de la subcategoría). */
export interface ProductRecord {
  id: number;
  sourceId: number | null;
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  categoryName: string;
  subCategoryCode: string;
  subCategoryName: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

const productColumns = {
  id: products.id,
  sourceId: products.sourceId,
  upcCode: products.upcCode,
  upcDescription: products.upcDescription,
  categoryCode: subCategories.categoryCode,
  categoryName: categories.name,
  subCategoryCode: products.subCategoryCode,
  subCategoryName: subCategories.name,
  dateAdded: products.dateAdded,
  updatedDate: products.updatedDate,
  addedBy: products.addedBy,
  modifiedBy: products.modifiedBy,
};

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  private baseQuery() {
    return this.db
      .select(productColumns)
      .from(products)
      .innerJoin(
        subCategories,
        eq(products.subCategoryCode, subCategories.code),
      )
      .innerJoin(categories, eq(subCategories.categoryCode, categories.code));
  }

  findAll(): Promise<ProductRecord[]> {
    return this.baseQuery().orderBy(asc(products.id));
  }

  findBySubCategory(subCategoryCode: string): Promise<ProductRecord[]> {
    return this.baseQuery()
      .where(eq(products.subCategoryCode, subCategoryCode))
      .orderBy(asc(products.id));
  }

  async findById(id: number): Promise<ProductRecord | undefined> {
    const [row] = await this.baseQuery().where(eq(products.id, id));
    return row;
  }

  async findIdByUpc(upcCode: string): Promise<number | undefined> {
    const [row] = await this.db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.upcCode, upcCode));
    return row?.id;
  }

  async insert(data: NewProductRow): Promise<number> {
    const [row] = await this.db
      .insert(products)
      .values(data)
      .returning({ id: products.id });
    return row.id;
  }

  async update(id: number, data: Partial<NewProductRow>): Promise<boolean> {
    const rows = await this.db
      .update(products)
      .set(data)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return rows.length > 0;
  }

  async delete(id: number): Promise<boolean> {
    const rows = await this.db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    return rows.length > 0;
  }
}
