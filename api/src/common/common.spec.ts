import { parseIsoUtc, toIsoUtc } from './dates';
import { hasValidUpcCheckDigit, isValidUpcFormat } from './upc';

describe('fechas ISO 8601 UTC', () => {
  it('formatea sin milisegundos', () => {
    expect(toIsoUtc(new Date('2026-01-15T14:30:00.123Z'))).toBe(
      '2026-01-15T14:30:00Z',
    );
  });

  it('interpreta el formato estricto', () => {
    expect(parseIsoUtc('2026-01-15T14:30:00Z')?.toISOString()).toBe(
      '2026-01-15T14:30:00.000Z',
    );
  });

  it.each([
    '2026-02-30T10:00:00Z',
    '15/03/2026 10:00',
    '2026-01-15T14:30:00',
    '2026-01-15T14:30:00-06:00',
  ])('rechaza %s', (value) => {
    expect(parseIsoUtc(value)).toBeNull();
  });
});

describe('UPC-A', () => {
  it('valida formato de 12 dígitos', () => {
    expect(isValidUpcFormat('010433218194')).toBe(true);
    expect(isValidUpcFormat('10433218194')).toBe(false);
  });

  it('valida el dígito verificador', () => {
    expect(hasValidUpcCheckDigit('036000291452')).toBe(true);
    expect(hasValidUpcCheckDigit('036000291453')).toBe(false);
  });
});
