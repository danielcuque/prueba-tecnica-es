import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { ProductsController } from './products.controller';
import { ProductsRepository } from './products.repository';
import { ProductsService } from './products.service';
import { SubCategoriesController } from './sub-categories.controller';

@Module({
  imports: [CatalogModule],
  controllers: [ProductsController, SubCategoriesController],
  providers: [ProductsService, ProductsRepository],
})
export class ProductsModule {}
