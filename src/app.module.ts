import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { I18nModule, InMemoryI18nLoader } from '@nestjs/i18n';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from './activity/activity.module.js';
import { AuthModule } from './auth/auth.module.js';
import { typeOrmFactory } from './database.js';
import { CATALOGS, SUPPORTED_LOCALES } from './i18n/i18n.js';
import { HealthController } from './health/health.controller.js';
import { GarmentsModule } from './garments/garments.module.js';
import { OutfitsModule } from './outfits/outfits.module.js';
import { TrendsModule } from './trends/trends.module.js';
import { UsersModule } from './users/users.module.js';
import { WeatherModule } from './weather/weather.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Language per request from Accept-Language (the web app sends the one the user picked).
    I18nModule.forRoot({
      loader: new InMemoryI18nLoader(CATALOGS),
      defaultLocale: 'es',
      supportedLocales: [...SUPPORTED_LOCALES],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: typeOrmFactory,
    }),
    ActivityModule,
    AuthModule,
    UsersModule,
    GarmentsModule,
    OutfitsModule,
    TrendsModule,
    WeatherModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
