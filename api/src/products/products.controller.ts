import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth.decorators';
import { CurrentUser, Roles } from '../auth/auth.decorators';
import { ProductDto } from './dto/product.dto';
import { ProductIdPipe } from './product-id.pipe';
import { ProductsService } from './products.service';

/**
 * Todos los endpoints exigen token (guard global). Lectura: admin y manager.
 * Escritura: solo admin (manager recibe 403).
 */
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  findAll() {
    return this.products.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ProductIdPipe) id: number) {
    return this.products.findOne(id);
  }

  @Post()
  @Roles('admin')
  create(@Body() dto: ProductDto, @CurrentUser() user: AuthUser) {
    return this.products.create(dto, user);
  }

  @Put(':id')
  @Roles('admin')
  update(
    @Param('id', ProductIdPipe) id: number,
    @Body() dto: ProductDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.products.update(id, dto, user);
  }

  /** DELETE y no GET /products/:id/delete: un GET no debe modificar datos. */
  @Delete(':id')
  @Roles('admin')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ProductIdPipe) id: number) {
    return this.products.remove(id);
  }
}
