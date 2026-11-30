import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GarmentsModule } from '../garments/garments.module.js';
import { TrendsModule } from '../trends/trends.module.js';
import { WeatherModule } from '../weather/weather.module.js';
import { ContextService } from './context.service.js';
import { Outfit } from './outfit.entity.js';
import { OutfitsController } from './outfits.controller.js';
import { OutfitsService } from './outfits.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Outfit]),
    GarmentsModule,
    WeatherModule,
    TrendsModule,
  ],
  controllers: [OutfitsController],
  providers: [OutfitsService, ContextService],
})
export class OutfitsModule {}
