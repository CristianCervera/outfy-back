import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { I18nValidationPipe } from '@nestjs/i18n';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new I18nValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  // Only needed when the web app is served from another origin without a proxy.
  const cors = config.get<string>('CORS_ORIGIN');
  if (cors) app.enableCors({ origin: cors.split(',') });
  // Render and other PaaS terminate TLS in a proxy in front of the app.
  app.set('trust proxy', 1);
  app.enableShutdownHooks();

  await app.listen(config.get('PORT', 3000), '0.0.0.0');
}
await bootstrap();
