import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.decorators';
import type { CatalogRepository } from '../catalog/catalog.repository';
import type { ProductDto } from './dto/product.dto';
import type { ProductRecord, ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';

const admin: AuthUser = {
  sub: 1,
  username: 'admin@prueba.local',
  role: 'admin',
};

const record = (overrides: Partial<ProductRecord> = {}): ProductRecord => ({
  id: 1,
  sourceId: 2,
  upcCode: '778100434956',
  upcDescription: 'Leche Entera 1L',
  categoryCode: 'LAC',
  categoryName: 'Lácteos',
  subCategoryCode: 'LAC-LEC',
  subCategoryName: 'Leches',
  dateAdded: new Date('2026-01-19T13:52:50Z'),
  updatedDate: new Date('2026-01-31T14:36:50Z'),
  addedBy: 'mrivera',
  modifiedBy: 'kmartinez',
  ...overrides,
});

const dto = (overrides: Partial<ProductDto> = {}): ProductDto => ({
  upcCode: '123456789012',
  upcDescription: 'Nuevo',
  categoryCode: 'LAC',
  subCategoryCode: 'LAC-LEC',
  ...overrides,
});

describe('ProductsService', () => {
  let repo: jest.Mocked<
    Pick<
      ProductsRepository,
      | 'findAll'
      | 'findById'
      | 'findIdByUpc'
      | 'insert'
      | 'update'
      | 'delete'
      | 'findBySubCategory'
    >
  >;
  let catalog: jest.Mocked<
    Pick<CatalogRepository, 'findCategory' | 'findSubCategory'>
  >;
  let service: ProductsService;

  beforeEach(() => {
    repo = {
      findAll: jest.fn(),
      findById: jest.fn(),
      findIdByUpc: jest.fn().mockResolvedValue(undefined),
      insert: jest.fn().mockResolvedValue(10),
      update: jest.fn().mockResolvedValue(true),
      delete: jest.fn(),
      findBySubCategory: jest.fn(),
    };
    catalog = {
      findCategory: jest
        .fn()
        .mockImplementation((code: string) =>
          Promise.resolve(
            ['LAC', 'BEB'].includes(code) ? { code, name: code } : undefined,
          ),
        ),
      findSubCategory: jest
        .fn()
        .mockImplementation((code: string) =>
          Promise.resolve(
            code === 'LAC-LEC'
              ? { code, name: code, categoryCode: 'LAC' }
              : undefined,
          ),
        ),
    };
    service = new ProductsService(
      repo as unknown as ProductsRepository,
      catalog as unknown as CatalogRepository,
    );
  });

  it('devuelve las fechas en ISO 8601 UTC sin milisegundos', async () => {
    repo.findById.mockResolvedValue(record());
    await expect(service.findOne(1)).resolves.toMatchObject({
      dateAdded: '2026-01-19T13:52:50Z',
      updatedDate: '2026-01-31T14:36:50Z',
      categoryCode: 'LAC',
    });
  });

  it('responde 404 si el producto no existe', async () => {
    repo.findById.mockResolvedValue(undefined);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    await expect(service.update(999, dto(), admin)).rejects.toThrow(
      NotFoundException,
    );
    repo.delete.mockResolvedValue(false);
    await expect(service.remove(999)).rejects.toThrow(NotFoundException);
  });

  describe('create', () => {
    it('fija la auditoría con el usuario del token y la hora del servidor', async () => {
      repo.findById.mockResolvedValue(record({ id: 10 }));
      const before = Date.now() - 1000;

      await service.create(dto(), admin);

      const data = repo.insert.mock.calls[0][0];
      expect(data.addedBy).toBe('admin@prueba.local');
      expect(data.modifiedBy).toBe('admin@prueba.local');
      expect(data.dateAdded.getTime()).toBeGreaterThanOrEqual(before);
      expect(data.updatedDate).toEqual(data.dateAdded);
    });

    it('rechaza un UPC que ya existe con 409', async () => {
      repo.findIdByUpc.mockResolvedValue(5);
      await expect(service.create(dto(), admin)).rejects.toThrow(
        ConflictException,
      );
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('rechaza una subcategoría que no pertenece a la categoría con 400', async () => {
      await expect(
        service.create(dto({ categoryCode: 'BEB' }), admin),
      ).rejects.toThrow(BadRequestException);
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('rechaza categoría o subcategoría inexistentes con 400', async () => {
      await expect(
        service.create(dto({ categoryCode: 'XXX' }), admin),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.create(dto({ subCategoryCode: 'LAC-XXX' }), admin),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    beforeEach(() => repo.findById.mockResolvedValue(record()));

    it('permite conservar el mismo UPC del producto editado', async () => {
      repo.findIdByUpc.mockResolvedValue(1);
      await service.update(1, dto({ upcCode: '778100434956' }), admin);
      expect(repo.update).toHaveBeenCalled();
    });

    it('rechaza cambiar a un UPC que usa otro producto', async () => {
      repo.findIdByUpc.mockResolvedValue(2);
      await expect(service.update(1, dto(), admin)).rejects.toThrow(
        ConflictException,
      );
    });

    it('actualiza modifiedBy/updatedDate pero no toca dateAdded/addedBy', async () => {
      await service.update(1, dto(), admin);
      const data = repo.update.mock.calls[0][1];
      expect(data.modifiedBy).toBe('admin@prueba.local');
      expect(data.updatedDate).toBeInstanceOf(Date);
      expect(data).not.toHaveProperty('dateAdded');
      expect(data).not.toHaveProperty('addedBy');
    });
  });
});
