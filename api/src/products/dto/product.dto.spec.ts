import { BadRequestException } from '@nestjs/common';
import { createValidationPipe } from '../../common/validation';
import { ProductDto } from './product.dto';

const pipe = createValidationPipe();
const validate = (body: unknown) =>
  pipe.transform(body, { type: 'body', metatype: ProductDto });

async function fieldErrors(body: unknown): Promise<Record<string, string[]>> {
  try {
    await validate(body);
  } catch (e) {
    expect(e).toBeInstanceOf(BadRequestException);
    return (
      (e as BadRequestException).getResponse() as {
        errors: Record<string, string[]>;
      }
    ).errors;
  }
  throw new Error('Se esperaba un error de validación');
}

const valid = {
  upcCode: '123456789012',
  categoryCode: 'LAC',
  subCategoryCode: 'LAC-LEC',
};

describe('ProductDto (validación de la API)', () => {
  it('acepta un producto válido y normaliza los códigos', async () => {
    const result = (await validate({
      ...valid,
      upcCode: ' 123456789012 ',
      categoryCode: 'lac',
      subCategoryCode: 'lac-lec',
    })) as ProductDto;
    expect(result).toMatchObject(valid);
  });

  it('indica cada campo obligatorio faltante con un solo mensaje', async () => {
    const errors = await fieldErrors({});
    expect(errors).toEqual({
      upcCode: ['El código UPC es obligatorio'],
      categoryCode: ['La categoría es obligatoria'],
      subCategoryCode: ['La subcategoría es obligatoria'],
    });
  });

  it('rechaza un UPC que no tiene 12 dígitos', async () => {
    const errors = await fieldErrors({ ...valid, upcCode: '4.24E+11' });
    expect(errors.upcCode[0]).toMatch(/12 dígitos/);
  });

  it('rechaza un UPC con dígito verificador incorrecto', async () => {
    const errors = await fieldErrors({ ...valid, upcCode: '123456789013' });
    // 12345678901 -> el dígito verificador correcto es 2
    expect(errors.upcCode[0]).toMatch(/verificador\) debería ser 2/);
  });

  it.each(['dateAdded', 'addedBy', 'updatedDate', 'modifiedBy', 'token'])(
    'no acepta el campo %s desde el cliente',
    async (field) => {
      const errors = await fieldErrors({ ...valid, [field]: 'x' });
      expect(errors[field]).toEqual([`El campo ${field} no está permitido`]);
    },
  );
});
