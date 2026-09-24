import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './users/users.module';
import { NewsModule } from './news/news.module';
import { CategoriesModule } from './categories/categories.module';
import { AuthenticationModule } from './authentication/authentication.module';
import { UserActionsModule } from './user-actions/user-actions.module';

@Module({
  imports: [
    // Database bağlantı ayarları. autoLoadEntities: true sayesinde her
    // modülün forFeature([...]) ile tanıttığı entity'ler otomatik bulunuyor,
    // hepsini burada tek tek listelemek zorunda kalmıyoruz.
    // synchronize: true, entity'lerdeki değişiklikleri database şemasına
    // otomatik yansıtır
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'deneme_proje_new',
      autoLoadEntities: true,
      synchronize: true,
    }),
    UsersModule,
    NewsModule,
    CategoriesModule,
    AuthenticationModule,
    UserActionsModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
