import { Controller, Get } from '@nestjs/common';
import { buildImportLog } from './import-log';
import { ImportRowsRepository } from './import-rows.repository';

/**
 * Bitácora de la última carga inicial (solo lectura, requiere token).
 * La carga en sí NO se expone como endpoint: se ejecuta con `npm run load`.
 */
@Controller('import')
export class ImportController {
  constructor(private readonly rows: ImportRowsRepository) {}

  @Get('rows')
  async findRows() {
    const [rows, importedAt] = await Promise.all([
      this.rows.findAll(),
      this.rows.lastImportedAt(),
    ]);
    return buildImportLog(rows, importedAt);
  }
}
