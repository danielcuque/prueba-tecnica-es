import {
  BadRequestException,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';

/** Aplana los errores de class-validator a { campo: [mensajes] }. */
export function flattenValidationErrors(
  errors: ValidationError[],
  parent = '',
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const error of errors) {
    const field = parent ? `${parent}.${error.property}` : error.property;
    if (error.constraints) {
      result[field] = Object.entries(error.constraints).map(([rule, msg]) =>
        rule === 'whitelistValidation'
          ? `El campo ${field} no está permitido`
          : msg,
      );
    }
    if (error.children?.length) {
      Object.assign(result, flattenValidationErrors(error.children, field));
    }
  }
  return result;
}

export function createValidationPipe() {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    // Campos no permitidos (ej. addedBy, dateAdded, token) se rechazan con 400 explícito
    // en lugar de ignorarse en silencio.
    forbidNonWhitelisted: true,
    stopAtFirstError: true,
    exceptionFactory: (errors) => {
      const fieldErrors = flattenValidationErrors(errors);
      return new BadRequestException({
        message: Object.values(fieldErrors).flat().join('; '),
        errors: fieldErrors,
      });
    },
  });
}
