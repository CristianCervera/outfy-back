import type { Season } from '../common/enums.js';

export const SEASON_LABELS: Record<Season, string> = {
  spring: 'Primavera',
  summer: 'Verano',
  autumn: 'Otoño',
  winter: 'Invierno',
};

/** Meteorological season, flipped for the southern hemisphere. */
export function seasonFor(date: Date, latitude?: number | null): Season {
  const m = date.getMonth(); // 0 = January
  const north: Season =
    m <= 1 || m === 11
      ? 'winter'
      : m <= 4
        ? 'spring'
        : m <= 7
          ? 'summer'
          : 'autumn';
  if (latitude == null || latitude >= 0) return north;
  return (
    {
      winter: 'summer',
      summer: 'winter',
      spring: 'autumn',
      autumn: 'spring',
    } as const
  )[north];
}
