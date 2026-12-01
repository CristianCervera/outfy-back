import { Injectable } from '@nestjs/common';
import type { Season } from '../common/enums.js';
import { Trend } from '../trends/trend.entity.js';
import { TrendsService } from '../trends/trends.service.js';
import { User } from '../users/user.entity.js';
import { seasonFor } from '../weather/season.js';
import { I18nService } from '@nestjs/i18n';
import { Weather, WeatherService } from '../weather/weather.service.js';

export interface ContextOptions {
  latitude?: number;
  longitude?: number;
  temperature?: number;
  rainy?: boolean;
  useWeather?: boolean;
}

export interface ResolvedContext {
  date: string;
  season: Season;
  seasonLabel: string;
  location: { name: string | null; latitude: number; longitude: number } | null;
  weather: Weather | null;
  weatherError: string | null;
  temperature: number | null;
  rainy: boolean;
  windy: boolean;
  trends: Trend[];
}

/** Works out season, weather and trends for a recommendation. */
@Injectable()
export class ContextService {
  constructor(
    private readonly weather: WeatherService,
    private readonly trends: TrendsService,
    private readonly i18n: I18nService,
  ) {}

  async resolve(user: User, opts: ContextOptions): Promise<ResolvedContext> {
    const now = new Date();
    const hasQueryCoords = opts.latitude != null && opts.longitude != null;
    const latitude = hasQueryCoords ? opts.latitude! : user.latitude;
    const longitude = hasQueryCoords ? opts.longitude! : user.longitude;
    const location =
      latitude != null && longitude != null
        ? { name: hasQueryCoords ? null : user.city, latitude, longitude }
        : null;

    let weather: Weather | null = null;
    let weatherError: string | null = null;
    if (opts.useWeather !== false && opts.temperature == null && location) {
      try {
        weather = await this.weather.current(
          location.latitude,
          location.longitude,
        );
      } catch (error) {
        weatherError = (error as Error).message;
      }
    }

    const season = seasonFor(now, latitude);
    return {
      date: now.toISOString(),
      season,
      seasonLabel: this.i18n.translate(`seasons.${season}`),
      location,
      weather,
      weatherError,
      temperature: opts.temperature ?? weather?.apparentTemperature ?? null,
      rainy: opts.rainy ?? weather?.rainy ?? false,
      windy: weather?.windy ?? false,
      trends: (await this.trends.forSeason(season)).map((t) =>
        this.trends.localize(t),
      ),
    };
  }
}
