import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// Bu dosya, gerçek Postgres'e bağlanan bir Nest uygulaması ayağa kaldırır.
// Sadece veri YAZMAYAN, davranışı doğrulayan minimal testler içerir
// (ValidationPipe ve JwtAuthGuard'ın gerçekten çalıştığını doğrulamak için).
describe('AppModule (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // main.ts'teki global pipe testte de aynı şekilde çalışmalı.
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /authentication/login - geçersiz body 400 döner', () => {
    return request(app.getHttpServer())
      .post('/authentication/login')
      .send({ email: 'gecersiz-email' })
      .expect(400);
  });

  it('GET /news - herkese açık (@Public), token olmadan 200 döner', () => {
    return request(app.getHttpServer()).get('/news').expect(200);
  });

  it('POST /news - token olmadan 401 döner (JwtAuthGuard global)', () => {
    return request(app.getHttpServer())
      .post('/news')
      .send({ title: 'x', body: 'y', categoryId: 1 })
      .expect(401);
  });

  it('GET /users - token olmadan 401 döner (sadece admin görebilir)', () => {
    return request(app.getHttpServer()).get('/users').expect(401);
  });

  it('GET /olmayan-adres - 404 döner (index.html ile 200 değil)', () => {
    return request(app.getHttpServer()).get('/olmayan-adres').expect(404);
  });

  it('POST /users - DTOda olmayan bir alan gönderilirse 400 döner', () => {
    return request(app.getHttpServer())
      .post('/users')
      .send({
        firstName: 'Test',
        lastName: 'User',
        email: 'test@example.com',
        password: '123456',
        role: 'admin',
      })
      .expect(400);
  });
});
