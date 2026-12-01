import { I18nService, t } from '@nestjs/i18n';
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface Weather {
  temperature: number;
  apparentTemperature: number;
  min: number;
  max: number;
  precipitation: number;
  precipitationProbability: number;
  windSpeed: number;
  humidity: number;
  weatherCode: number;
  description: string;
  icon: string;
  isDay: boolean;
  rainy: boolean;
  windy: boolean;
}

export interface Place {
  name: string;
  region: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
}

/** Icon for each WMO weather code (Open-Meteo); descriptions are in the i18n catalogs. */
const WMO: Record<number, string> = {
  0: 'sunny',
  1: 'sunny',
  2: 'partly',
  3: 'cloudy',
  45: 'fog',
  48: 'fog',
  51: 'drizzle',
  53: 'drizzle',
  55: 'drizzle',
  56: 'drizzle',
  57: 'drizzle',
  61: 'rain',
  63: 'rain',
  65: 'rain',
  66: 'rain',
  67: 'rain',
  71: 'snow',
  73: 'snow',
  75: 'snow',
  77: 'snow',
  80: 'rain',
  81: 'rain',
  82: 'rain',
  85: 'snow',
  86: 'snow',
  95: 'storm',
  96: 'storm',
  99: 'storm',
};

const CACHE_MS = 15 * 60 * 1000;

/** Weather from Open-Meteo (free, no API key). */
@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name);
  private readonly cache = new Map<string, { at: number; value: Weather }>();
  private readonly forecastUrl: string;
  private readonly geocodingUrl: string;

  constructor(
    config: ConfigService,
    private readonly i18n: I18nService,
  ) {
    this.forecastUrl = config.get(
      'WEATHER_API_URL',
      'https://api.open-meteo.com/v1/forecast',
    );
    this.geocodingUrl = config.get(
      'GEOCODING_API_URL',
      'https://geocoding-api.open-meteo.com/v1/search',
    );
  }

  async current(latitude: number, longitude: number): Promise<Weather> {
    const key = `${latitude.toFixed(2)},${longitude.toFixed(2)}`;
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.at < CACHE_MS)
      return this.localize(cached.value);

    const url = new URL(this.forecastUrl);
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current:
        'temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,relative_humidity_2m,is_day',
      daily:
        'temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      timezone: 'auto',
      forecast_days: '1',
    }).toString();

    type Response = {
      current: Record<string, number>;
      daily: Record<string, number[]>;
    };
    const data = await this.fetchJson<Response>(url);
    const c = data.current;
    const code = c.weather_code ?? 0;
    const icon = WMO[code] ?? 'cloudy';
    const probability = data.daily.precipitation_probability_max?.[0] ?? 0;
    const value: Weather = {
      temperature: c.temperature_2m,
      apparentTemperature: c.apparent_temperature ?? c.temperature_2m,
      min: data.daily.temperature_2m_min?.[0] ?? c.temperature_2m,
      max: data.daily.temperature_2m_max?.[0] ?? c.temperature_2m,
      precipitation: c.precipitation ?? 0,
      precipitationProbability: probability,
      windSpeed: c.wind_speed_10m ?? 0,
      humidity: c.relative_humidity_2m ?? 0,
      weatherCode: code,
      description: '',
      icon,
      isDay: c.is_day !== 0,
      rainy:
        ['rain', 'drizzle', 'storm', 'snow'].includes(icon) ||
        probability >= 50,
      windy: (c.wind_speed_10m ?? 0) >= 30,
    };
    this.cache.set(key, { at: Date.now(), value });
    return this.localize(value);
  }

  /** Fills the description in the language of the current request. */
  private localize(value: Weather): Weather {
    const key = `weather.${value.weatherCode}`;
    return {
      ...value,
      description: this.i18n.exists(key)
        ? this.i18n.translate(key)
        : this.i18n.t('weather.unknown'),
    };
  }

  async searchPlaces(name: string): Promise<Place[]> {
    const url = new URL(this.geocodingUrl);
    url.search = new URLSearchParams({
      name,
      count: '6',
      language: 'es',
      format: 'json',
    }).toString();
    const data = await this.fetchJson<{
      results?: Record<string, string | number>[];
    }>(url);
    return (data.results ?? []).map((r) => ({
      name: String(r.name),
      region: (r.admin1 as string) ?? null,
      country: (r.country as string) ?? null,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
    }));
  }

  private async fetchJson<T>(url: URL): Promise<T> {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (error) {
      this.logger.warn(
        `Servicio meteorológico no disponible (${url.host}): ${String(error)}`,
      );
      throw new ServiceUnavailableException(t('errors.weatherUnavailable'));
    }
  }
}
