import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { ImportController } from './import.controller';
import { ImportRowsRepository } from './import-rows.repository';
import { ImportService } from './import.service';

@Module({
  imports: [UsersModule],
  controllers: [ImportController],
  providers: [ImportService, ImportRowsRepository],
  exports: [ImportService],
})
export class ImportModule {}
