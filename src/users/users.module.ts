import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { User } from './entities/users.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserActionsModule } from '../user-actions/user-actions.module';
import { ImagesModule } from '../images/images.module';

@Module({
  imports: [TypeOrmModule.forFeature([User]), UserActionsModule, ImagesModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
