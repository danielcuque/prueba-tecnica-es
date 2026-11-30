import { Inject, Injectable } from '@nestjs/common';
import { asc, countDistinct, eq } from 'drizzle-orm';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import { categories, products, subCategories } from '../database/schema';

export interface CategoryView {
  code: string;
  name: string;
}

export interface SubCategoryView {
  code: string;
  name: string;
  categoryCode: string;
}

export interface CategorySummary extends CategoryView {
  subCategoryCount: number;
  productCount: number;
}

export interface SubCategorySummary extends SubCategoryView {
  productCount: number;
}

@Injectable()
export class CatalogRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  /** Categorías con cuántas subcategorías y productos tienen (left join: 0 si no hay). */
  listCategories(): Promise<CategorySummary[]> {
    return this.db
      .select({
        code: categories.code,
        name: categories.name,
        subCategoryCount: countDistinct(subCategories.code).mapWith(Number),
        productCount: countDistinct(products.id).mapWith(Number),
      })
      .from(categories)
      .leftJoin(subCategories, eq(subCategories.categoryCode, categories.code))
      .leftJoin(products, eq(products.subCategoryCode, subCategories.code))
      .groupBy(categories.code, categories.name)
      .orderBy(asc(categories.code));
  }

  async findCategory(code: string): Promise<CategoryView | undefined> {
    const [row] = await this.db
      .select({ code: categories.code, name: categories.name })
      .from(categories)
      .where(eq(categories.code, code));
    return row;
  }

  /** Subcategorías de una categoría con su número de productos. */
  listSubCategories(categoryCode: string): Promise<SubCategorySummary[]> {
    return this.db
      .select({
        code: subCategories.code,
        name: subCategories.name,
        categoryCode: subCategories.categoryCode,
        productCount: countDistinct(products.id).mapWith(Number),
      })
      .from(subCategories)
      .leftJoin(products, eq(products.subCategoryCode, subCategories.code))
      .where(eq(subCategories.categoryCode, categoryCode))
      .groupBy(
        subCategories.code,
        subCategories.name,
        subCategories.categoryCode,
      )
      .orderBy(asc(subCategories.code));
  }

  async findSubCategory(code: string): Promise<SubCategoryView | undefined> {
    const [row] = await this.db
      .select()
      .from(subCategories)
      .where(eq(subCategories.code, code));
    return row;
  }
}
