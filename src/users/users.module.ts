// Module Decorator'ü için Module import ettik.
// Aynı şekilde UsersController ve UsersService hakkında bilgi vereceğiz.
import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

// Nestjs'e açıklama yaptık.
@Module({
  imports: [],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
