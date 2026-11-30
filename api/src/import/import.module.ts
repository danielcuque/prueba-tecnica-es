import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { ImportService } from './import.service';

@Module({
  imports: [UsersModule],
  providers: [ImportService],
  exports: [ImportService],
})
export class ImportModule {}
