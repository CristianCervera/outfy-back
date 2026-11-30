import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from './activity/activity.module.js';
import { AuthModule } from './auth/auth.module.js';
import { typeOrmFactory } from './database.js';
import { HealthController } from './health/health.controller.js';
import { GarmentsModule } from './garments/garments.module.js';
import { OutfitsModule } from './outfits/outfits.module.js';
import { TrendsModule } from './trends/trends.module.js';
import { UsersModule } from './users/users.module.js';
import { WeatherModule } from './weather/weather.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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
