import { buildImportLog } from './import-log';
import type { ImportRowRecord } from './import-rows.repository';

const row = (lineNumber: number, status: string): ImportRowRecord => ({
  lineNumber,
  sourceId: String(lineNumber),
  upcCode: null,
  status,
  reasonCode: status === 'REJECTED' ? 'INVALID_UPC' : null,
  reason: null,
  raw: `${lineNumber},...`,
});

describe('buildImportLog (GET /import/rows)', () => {
  it('cuenta las filas por estado y formatea la fecha de la carga', () => {
    const log = buildImportLog(
      [
        row(2, 'LOADED'),
        row(3, 'LOADED'),
        row(4, 'REPAIRED'),
        row(5, 'DUPLICATE'),
        row(6, 'REJECTED'),
      ],
      new Date('2026-11-30T20:07:59.123Z'),
    );
    expect(log.importedAt).toBe('2026-11-30T20:07:59Z');
    expect(log.summary).toEqual({
      total: 5,
      loaded: 2,
      repaired: 1,
      duplicate: 1,
      rejected: 1,
    });
    expect(log.rows.map((r) => r.lineNumber)).toEqual([2, 3, 4, 5, 6]);
  });

  it('sin carga previa devuelve importedAt null y conteos en cero', () => {
    expect(buildImportLog([], null)).toEqual({
      importedAt: null,
      summary: { total: 0, loaded: 0, repaired: 0, duplicate: 0, rejected: 0 },
      rows: [],
    });
  });
});
