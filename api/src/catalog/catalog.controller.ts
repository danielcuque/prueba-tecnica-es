import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { CatalogRepository } from './catalog.repository';

/** Consulta de solo lectura para los formularios (el CRUD de categorías está fuera del alcance). */
@Controller('categories')
export class CatalogController {
  constructor(private readonly catalog: CatalogRepository) {}

  @Get()
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get(':categoryCode/subcategories')
  async listSubCategories(@Param('categoryCode') rawCode: string) {
    const code = rawCode.trim().toUpperCase();
    const category = await this.catalog.findCategory(code);
    if (!category) {
      throw new NotFoundException(`La categoría ${code} no existe`);
    }
    return this.catalog.listSubCategories(code);
  }
}
