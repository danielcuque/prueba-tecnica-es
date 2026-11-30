import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import type { Database } from '../database/database.module';
import { DRIZZLE } from '../database/database.module';
import { categories, subCategories } from '../database/schema';

export interface CategoryView {
  code: string;
  name: string;
}

export interface SubCategoryView {
  code: string;
  name: string;
  categoryCode: string;
}

@Injectable()
export class CatalogRepository {
  constructor(@Inject(DRIZZLE) private readonly db: Database) {}

  listCategories(): Promise<CategoryView[]> {
    return this.db
      .select({ code: categories.code, name: categories.name })
      .from(categories)
      .orderBy(asc(categories.code));
  }

  async findCategory(code: string): Promise<CategoryView | undefined> {
    const [row] = await this.db
      .select({ code: categories.code, name: categories.name })
      .from(categories)
      .where(eq(categories.code, code));
    return row;
  }

  listSubCategories(categoryCode: string): Promise<SubCategoryView[]> {
    return this.db
      .select()
      .from(subCategories)
      .where(eq(subCategories.categoryCode, categoryCode))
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
