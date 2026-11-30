import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { CatalogRepository } from '../catalog/catalog.repository';
import { ProductsService } from './products.service';

/** Desde una SubCategoría: su Categoría y todos sus productos (HU-01, criterio 1). */
@Controller('subcategories')
export class SubCategoriesController {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly products: ProductsService,
  ) {}

  @Get(':subCategoryCode')
  async findOne(@Param('subCategoryCode') rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const subCategory = await this.catalog.findSubCategory(code);
    if (!subCategory) {
      throw new NotFoundException(`La subcategoría ${code} no existe`);
    }
    const category = await this.catalog.findCategory(subCategory.categoryCode);
    const products = await this.products.findBySubCategory(code);
    return {
      code: subCategory.code,
      name: subCategory.name,
      category,
      products,
    };
  }
}
