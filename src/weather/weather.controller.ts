import { t } from '@nestjs/i18n';
import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude } from 'class-validator';
import { WeatherService } from './weather.service.js';

class Coords {
  @Type(() => Number) @IsLatitude() lat: number;
  @Type(() => Number) @IsLongitude() lon: number;
}

@Controller('weather')
export class WeatherController {
  constructor(private readonly weather: WeatherService) {}

  @Get()
  current(@Query() q: Coords) {
    return this.weather.current(q.lat, q.lon);
  }

  @Get('places')
  places(@Query('q') q?: string) {
    if (!q || q.trim().length < 2)
      throw new BadRequestException(t('errors.placeQueryTooShort'));
    return this.weather.searchPlaces(q.trim().slice(0, 80));
  }
}
