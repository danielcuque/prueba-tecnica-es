import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.decorators';
import { CatalogRepository } from '../catalog/catalog.repository';
import { toIsoUtc } from '../common/dates';
import { ProductDto } from './dto/product.dto';
import { ProductRecord, ProductsRepository } from './products.repository';

export interface ProductResponse {
  id: number;
  sourceId: number | null;
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  categoryName: string;
  subCategoryCode: string;
  subCategoryName: string;
  dateAdded: string;
  updatedDate: string;
  addedBy: string;
  modifiedBy: string;
}

export function toProductResponse(p: ProductRecord): ProductResponse {
  return {
    ...p,
    dateAdded: toIsoUtc(p.dateAdded),
    updatedDate: toIsoUtc(p.updatedDate),
  };
}

/** Hora del servidor truncada a segundos (el formato acordado no lleva milisegundos). */
function nowUtc(): Date {
  const now = new Date();
  now.setUTCMilliseconds(0);
  return now;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly repo: ProductsRepository,
    private readonly catalog: CatalogRepository,
  ) {}

  async findAll(): Promise<ProductResponse[]> {
    return (await this.repo.findAll()).map(toProductResponse);
  }

  async findBySubCategory(code: string): Promise<ProductResponse[]> {
    return (await this.repo.findBySubCategory(code)).map(toProductResponse);
  }

  async findOne(id: number): Promise<ProductResponse> {
    const product = await this.repo.findById(id);
    if (!product) throw this.notFound(id);
    return toProductResponse(product);
  }

  async create(dto: ProductDto, user: AuthUser): Promise<ProductResponse> {
    await this.assertClassification(dto.categoryCode, dto.subCategoryCode);
    await this.assertUpcAvailable(dto.upcCode);

    const now = nowUtc();
    const id = await this.repo.insert({
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? '',
      subCategoryCode: dto.subCategoryCode,
      dateAdded: now,
      updatedDate: now,
      addedBy: user.username,
      modifiedBy: user.username,
    });
    return this.findOne(id);
  }

  async update(
    id: number,
    dto: ProductDto,
    user: AuthUser,
  ): Promise<ProductResponse> {
    const current = await this.repo.findById(id);
    if (!current) throw this.notFound(id);

    await this.assertClassification(dto.categoryCode, dto.subCategoryCode);
    await this.assertUpcAvailable(dto.upcCode, id);

    await this.repo.update(id, {
      upcCode: dto.upcCode,
      upcDescription: dto.upcDescription ?? '',
      subCategoryCode: dto.subCategoryCode,
      updatedDate: nowUtc(),
      modifiedBy: user.username,
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const deleted = await this.repo.delete(id);
    if (!deleted) throw this.notFound(id);
  }

  /** La SubCategoría debe existir y pertenecer a la Categoría indicada. */
  private async assertClassification(
    categoryCode: string,
    subCategoryCode: string,
  ) {
    const category = await this.catalog.findCategory(categoryCode);
    if (!category) {
      throw fieldError(
        'categoryCode',
        `La categoría ${categoryCode} no existe`,
      );
    }
    const subCategory = await this.catalog.findSubCategory(subCategoryCode);
    if (!subCategory) {
      throw fieldError(
        'subCategoryCode',
        `La subcategoría ${subCategoryCode} no existe`,
      );
    }
    if (subCategory.categoryCode !== categoryCode) {
      throw fieldError(
        'subCategoryCode',
        `La subcategoría ${subCategoryCode} no pertenece a la categoría ${categoryCode}`,
      );
    }
  }

  /**
   * Verificación previa para dar un mensaje claro. La garantía real es el índice
   * único de la BD: si dos peticiones compiten, el filtro global traduce el 23505 a 409.
   */
  private async assertUpcAvailable(upcCode: string, exceptId?: number) {
    const existingId = await this.repo.findIdByUpc(upcCode);
    if (existingId !== undefined && existingId !== exceptId) {
      const message = `Ya existe un producto con el código UPC ${upcCode}`;
      throw new ConflictException({
        message,
        errors: { upcCode: [message] },
        // Permite al Front enlazar al producto que ya usa ese UPC.
        meta: { existingProductId: existingId },
      });
    }
  }

  private notFound(id: number) {
    return new NotFoundException(`El producto con id ${id} no existe`);
  }
}

function fieldError(field: string, message: string) {
  return new BadRequestException({ message, errors: { [field]: [message] } });
}
