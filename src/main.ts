import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors();
  app.setGlobalPrefix('api/v1');

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );
  app.useGlobalInterceptors(new TransformInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new HttpExceptionFilter());

    const config = new DocumentBuilder()
    .setTitle('FO Network Management API')
    .setDescription(
      [
        'API pemetaan dan tracing jaringan fiber optik.',
        '',
        '**Cara memakai:** jalankan `POST /auth/login`, salin `access_token`, klik tombol **Authorize** lalu tempel tokennya.',
        '',
        '**Hak akses:** `VIEWER` hanya melihat data. `EDITOR` bisa menambah, mengubah, dan menghapus data jaringan. `ADMIN` juga mengelola user dan melihat audit log.',
        '',
        'Dokumen OpenAPI (JSON) ada di `/api/docs-json`, bisa diimpor ke Postman atau dipakai untuk membuat client otomatis.',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Login dan profil')
    .addTag('users', 'Manajemen akun (ADMIN)')
    .addTag('sites', 'Titik lokasi: POP, ODC, ODP, gedung')
    .addTag('clients', 'Pelanggan di tiap site')
    .addTag('closures', 'Closure/sambungan di lapangan')
    .addTag('cables', 'Kabel, tube, dan core')
    .addTag('splices', 'Sambungan core di closure, termasuk import CSV')
    .addTag('circuits', 'Layanan antara dua site')
    .addTag('trace', 'Penelusuran jalur dan analisis dampak gangguan')
    .addTag('topology', 'Data node dan edge untuk visualisasi')
    .addTag('audit-logs', 'Riwayat perubahan data (ADMIN)')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`Server: http://localhost:${port}/api/v1`);
  console.log(`Swagger: http://localhost:${port}/api/docs`);
}
bootstrap();