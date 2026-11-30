import { ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { ActivityLog } from './activity/activity.entity.js';
import { Garment } from './garments/garment.entity.js';
import { Photo } from './garments/photo.entity.js';
import { Outfit } from './outfits/outfit.entity.js';
import { Trend } from './trends/trend.entity.js';
import { User } from './users/user.entity.js';

export const ENTITIES = [User, ActivityLog, Garment, Photo, Outfit, Trend];

export function databaseOptions(
  get: (key: string) => string | undefined,
): DataSourceOptions {
  const url = get('DATABASE_URL');
  return {
    type: 'postgres',
    ...(url
      ? { url }
      : {
          host: get('DB_HOST') ?? 'localhost',
          port: Number(get('DB_PORT') ?? 5432),
          username: get('DB_USER') ?? 'outfy',
          password: get('DB_PASSWORD') ?? 'outfy',
          database: get('DB_NAME') ?? 'outfy',
        }),
    ssl: get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : undefined,
    entities: ENTITIES,
    migrations: [join(import.meta.dirname, 'migrations', '*.{js,ts}')],
    migrationsRun: true,
    synchronize: false,
  };
}

export const typeOrmFactory = (config: ConfigService) =>
  databaseOptions((key) => config.get<string>(key));
