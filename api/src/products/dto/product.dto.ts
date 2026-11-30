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
import { hasValidUpcCheckDigit, isValidUpcFormat } from '../../common/upc';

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
    message: 'upcCode no es un UPC-A válido (dígito verificador incorrecto)',
  })
  @Matches(/^\d{12}$/, {
    message: 'upcCode debe tener exactamente 12 dígitos numéricos',
  })
  @IsString({ message: 'upcCode debe ser texto' })
  @IsNotEmpty({ message: 'upcCode es obligatorio' })
  @Transform(trim)
  upcCode!: string;

  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'upcDescription debe ser texto' })
  @MaxLength(255, { message: 'upcDescription admite máximo 255 caracteres' })
  upcDescription?: string;

  @IsString({ message: 'categoryCode debe ser texto' })
  @IsNotEmpty({ message: 'categoryCode es obligatorio' })
  @Transform(trimUpper)
  categoryCode!: string;

  @IsString({ message: 'subCategoryCode debe ser texto' })
  @IsNotEmpty({ message: 'subCategoryCode es obligatorio' })
  @Transform(trimUpper)
  subCategoryCode!: string;
}
