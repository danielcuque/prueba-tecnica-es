import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateCsvRecord } from './csv-row.validator';
import { buildImportPlan } from './import-plan';

const HEADER =
  'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';
const row = (overrides: Partial<Record<string, string>> = {}) => {
  const base = {
    Id: '1',
    UpcDescription: 'Leche Entera 1L',
    UpcCode: '778100434956',
    CategoryCode: 'LAC',
    SubCategoryCode: 'LAC-LEC',
    DateAdded: '2026-01-19T13:52:50Z',
    UpdatedDate: '2026-01-31T14:36:50Z',
    AddedBy: 'mrivera',
    ModifiedBy: 'kmartinez',
    ...overrides,
  };
  return Object.values(base);
};

describe('validateCsvRecord', () => {
  it('acepta una fila válida', () => {
    const r = validateCsvRecord(row());
    expect(r.ok).toBe(true);
  });

  it('conserva el cero a la izquierda del UPC', () => {
    const r = validateCsvRecord(row({ UpcCode: '010433218194' }));
    expect(r.ok && r.product.upcCode).toBe('010433218194');
  });

  it.each([
    ['11 dígitos (Excel quitó el 0)', '10433218194'],
    ['notación científica', '4.24E+11'],
    ['letra O en lugar de cero', '32871O122691'],
  ])('rechaza UPC con %s', (_case, upc) => {
    const r = validateCsvRecord(row({ UpcCode: upc }));
    expect(r).toMatchObject({ ok: false, reasonCode: 'INVALID_UPC' });
  });

  it('rechaza UPC con dígito verificador inválido', () => {
    const r = validateCsvRecord(row({ UpcCode: '600133890832' }));
    expect(r).toMatchObject({
      ok: false,
      reasonCode: 'INVALID_UPC_CHECK_DIGIT',
    });
  });

  it('normaliza espacios y minúsculas', () => {
    const r = validateCsvRecord(
      row({
        UpcCode: ' 778100434956 ',
        CategoryCode: 'lac',
        SubCategoryCode: 'lac-yog',
      }),
    );
    expect(r.ok && r.product).toMatchObject({
      upcCode: '778100434956',
      categoryCode: 'LAC',
      subCategoryCode: 'LAC-YOG',
    });
  });

  it.each(['UpcCode', 'CategoryCode', 'SubCategoryCode'])(
    'rechaza %s vacío',
    (field) => {
      const r = validateCsvRecord(row({ [field]: '' }));
      expect(r).toMatchObject({ ok: false, reasonCode: 'MISSING_FIELD' });
    },
  );

  it('acepta descripción vacía (no es obligatoria)', () => {
    expect(validateCsvRecord(row({ UpcDescription: '' })).ok).toBe(true);
  });

  it('rechaza subcategoría que no pertenece a la categoría', () => {
    const r = validateCsvRecord(
      row({ CategoryCode: 'BEB', SubCategoryCode: 'LAC-LEC' }),
    );
    expect(r).toMatchObject({ ok: false, reasonCode: 'SUBCATEGORY_MISMATCH' });
  });

  it.each([
    ['fecha inexistente', '2026-02-30T10:00:00Z'],
    ['formato local', '15/03/2026 10:00'],
  ])('rechaza %s', (_case, date) => {
    const r = validateCsvRecord(row({ DateAdded: date }));
    expect(r).toMatchObject({ ok: false, reasonCode: 'INVALID_DATE' });
  });

  it('rechaza UpdatedDate anterior a DateAdded', () => {
    const r = validateCsvRecord(
      row({
        DateAdded: '2026-06-20T10:00:00Z',
        UpdatedDate: '2026-01-05T09:00:00Z',
      }),
    );
    expect(r).toMatchObject({ ok: false, reasonCode: 'INVALID_AUDIT_DATES' });
  });

  it('repara una coma sin comillas en la descripción', () => {
    const fields = row({ UpcDescription: 'Cereal Maíz 500g' });
    fields.splice(2, 0, ' Pack 2');
    const r = validateCsvRecord(fields);
    expect(r).toMatchObject({ ok: true, repaired: true });
    expect(r.ok && r.product.upcDescription).toBe('Cereal Maíz 500g, Pack 2');
  });

  it('rechaza filas con columnas de menos', () => {
    const r = validateCsvRecord(row().slice(0, 5));
    expect(r).toMatchObject({ ok: false, reasonCode: 'COLUMN_COUNT' });
  });
});

describe('buildImportPlan', () => {
  it('carga una sola vez una fila duplicada exacta', () => {
    const line = row().join(',');
    const plan = buildImportPlan([HEADER, line, line].join('\n'));
    expect(plan.products).toHaveLength(1);
    expect(plan.rows.map((r) => r.status)).toEqual(['LOADED', 'DUPLICATE']);
  });

  it('rechaza un UPC repetido con datos distintos (gana la primera aparición)', () => {
    const plan = buildImportPlan(
      [
        HEADER,
        row().join(','),
        row({ Id: '2', UpcDescription: 'Otro' }).join(','),
      ].join('\n'),
    );
    expect(plan.products).toHaveLength(1);
    expect(plan.rows[1]).toMatchObject({
      status: 'REJECTED',
      reasonCode: 'UPC_CONFLICT',
      lineNumber: 3,
    });
  });

  it('no usa el Id del archivo como llave (Id repetido con UPC distinto se carga)', () => {
    const plan = buildImportPlan(
      [
        HEADER,
        row().join(','),
        row({ UpcCode: '641395376723' }).join(','),
      ].join('\n'),
    );
    expect(plan.products).toHaveLength(2);
  });

  it('falla si el encabezado no es el esperado', () => {
    expect(() => buildImportPlan('a,b,c\n1,2,3')).toThrow(/Encabezado/);
  });

  it('registra todas las filas de data/productos.csv con su resultado', () => {
    const csv = readFileSync(
      join(__dirname, '..', '..', '..', 'data', 'productos.csv'),
      'utf8',
    );
    const plan = buildImportPlan(csv);
    const count = (s: string) => plan.rows.filter((r) => r.status === s).length;

    expect(plan.rows).toHaveLength(120);
    expect(plan.products).toHaveLength(108);
    expect(count('LOADED') + count('REPAIRED')).toBe(108);
    expect(count('REPAIRED')).toBe(1);
    expect(count('DUPLICATE')).toBe(1);
    expect(count('REJECTED')).toBe(11);
    expect(plan.categories).toEqual(['BEB', 'LAC', 'LIM', 'PAN', 'SNK']);
    expect(plan.subCategories).toHaveLength(17);
  });
});
