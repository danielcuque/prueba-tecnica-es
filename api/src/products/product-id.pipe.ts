import {
  BadRequestException,
  Injectable,
  NotFoundException,
  PipeTransform,
} from '@nestjs/common';

const MAX_SERIAL = 2_147_483_647;

/** Id de producto: entero positivo. Fuera del rango de la columna serial => no existe (404). */
@Injectable()
export class ProductIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(
        'El id del producto debe ser un entero positivo',
      );
    }
    const id = Number(value);
    if (id < 1 || id > MAX_SERIAL) {
      throw new NotFoundException(`El producto con id ${value} no existe`);
    }
    return id;
  }
}
