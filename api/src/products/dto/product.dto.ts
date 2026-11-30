import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateBy,
  ValidationOptions,
} from 'class-validator';
import {
  expectedUpcCheckDigit,
  hasValidUpcCheckDigit,
  isValidUpcFormat,
} from '../../common/upc';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const trimUpper = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toUpperCase() : value;

/** Solo evalúa el dígito verificador si el formato ya es válido (evita mensajes repetidos). */
function IsUpcCheckDigitValid(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isUpcCheckDigitValid',
      validator: {
        validate: (value: unknown) =>
          typeof value !== 'string' ||
          !isValidUpcFormat(value) ||
          hasValidUpcCheckDigit(value),
      },
    },
    options,
  );
}

/**
 * Body para crear (POST) y reemplazar (PUT) un producto.
 *
 * Los campos de auditoría (dateAdded, addedBy, updatedDate, modifiedBy) NO se aceptan:
 * los fija la API con la hora del servidor y el usuario del token. Si el cliente los
 * envía, la validación responde 400 (forbidNonWhitelisted).
 */
export class ProductDto {
  // class-validator evalúa los decoradores de abajo hacia arriba y, con
  // stopAtFirstError, reporta solo el primero que falla: obligatorio -> texto -> formato.
  @IsUpcCheckDigitValid({
    message: ({ value }) =>
      `El código UPC no es válido: el último dígito (verificador) debería ser ${expectedUpcCheckDigit(String(value).slice(0, 11))}`,
  })
  @Matches(/^\d{12}$/, {
    message: 'El código UPC debe tener exactamente 12 dígitos',
  })
  @IsString({ message: 'El código UPC debe ser texto' })
  @IsNotEmpty({ message: 'El código UPC es obligatorio' })
  @Transform(trim)
  upcCode!: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'La descripción debe ser texto' })
  @MaxLength(255, {
    message: 'La descripción admite máximo 255 caracteres',
  })
  upcDescription?: string;

  @IsString({ message: 'La categoría debe ser texto' })
  @IsNotEmpty({ message: 'La categoría es obligatoria' })
  @Transform(trimUpper)
  categoryCode!: string;

  @IsString({ message: 'La subcategoría debe ser texto' })
  @IsNotEmpty({ message: 'La subcategoría es obligatoria' })
  @Transform(trimUpper)
  subCategoryCode!: string;
}
