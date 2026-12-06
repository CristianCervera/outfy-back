import {
  colorDistance,
  harmony,
  hexToHsl,
  isNeutral,
} from '../colors/color-utils.js';
import type { Season } from '../common/enums.js';
import { category, type Slot } from '../garments/catalog.js';

export interface EngineGarment {
  id: string;
  name: string;
  category: string;
  colorHex: string;
  secondaryColorHex?: string | null;
  pattern: string;
  styles: string[];
  seasons: string[];
  warmth: number;
  formality: number;
  waterproof: boolean;
  favorite?: boolean;
  lastWornAt?: Date | string | null;
}

export interface TrendInput {
  name: string;
  colors: string[];
  styles: string[];
  categories: string[];
}

export interface EngineContext {
  style?: string | null;
  /** Apparent ("feels like") temperature in °C. */
  temperature?: number | null;
  rainy?: boolean;
  windy?: boolean;
  season: Season;
  trends?: TrendInput[];
  preferredStyles?: string[];
  /** Garments that must appear in every suggestion. */
  includeIds?: string[];
  /** Garments that must not appear. */
  excludeIds?: string[];
  now?: Date;
  random?: () => number;
}

/**
 * Why an outfit was suggested, as a catalog key (`reasons.<key>`) and its
 * values. Turned into text in the request's language by `renderReason`.
 */
export interface Reason {
  key:
    | 'styleMatch'
    | 'neutralPalette'
    | 'accentOnBase'
    | 'colorHarmony'
    | 'rainReady'
    | 'layersFor'
    | 'lightFor'
    | 'trendColor'
    | 'trendLine'
    | 'fresh';
  /** Style codes, colour hexes and category codes stay raw until rendered. */
  args?: {
    style?: string;
    color?: string;
    temp?: number;
    layers?: string[];
    trend?: string;
    garment?: string;
  };
}

export interface Suggestion {
  garments: EngineGarment[];
  score: number;
  reasons: Reason[];
  breakdown: Record<string, number>;
}

/** How formal each style is, to judge garments that are not tagged with it. */
const STYLE_FORMALITY: Record<string, number> = {
  sporty: 1,
  streetwear: 1.5,
  casual: 2,
  boho: 2.5,
  minimalist: 3,
  party: 3.5,
  elegant: 4,
  business: 4,
  formal: 5,
};

const SEASON_TEMPERATURE: Record<Season, number> = {
  summer: 27,
  spring: 18,
  autumn: 14,
  winter: 6,
};

interface WeatherNeeds {
  temperature: number;
  outer: 'avoid' | 'optional' | 'required';
  minOuterWarmth: number;
  mid: 'avoid' | 'optional' | 'preferred' | 'required';
  targetWarmth: number;
  allowBareLegs: boolean;
}

export function weatherNeeds(temperature: number): WeatherNeeds {
  const t = temperature;
  if (t >= 25)
    return {
      temperature: t,
      outer: 'avoid',
      minOuterWarmth: 0,
      mid: 'avoid',
      targetWarmth: 2.5,
      allowBareLegs: true,
    };
  if (t >= 20)
    return {
      temperature: t,
      outer: 'optional',
      minOuterWarmth: 0,
      mid: 'avoid',
      targetWarmth: 3.5,
      allowBareLegs: true,
    };
  if (t >= 15)
    return {
      temperature: t,
      outer: 'optional',
      minOuterWarmth: 0,
      mid: 'optional',
      targetWarmth: 5.5,
      allowBareLegs: true,
    };
  if (t >= 9)
    return {
      temperature: t,
      outer: 'required',
      minOuterWarmth: 2,
      mid: 'preferred',
      targetWarmth: 7.5,
      allowBareLegs: false,
    };
  if (t >= 3)
    return {
      temperature: t,
      outer: 'required',
      minOuterWarmth: 3,
      mid: 'preferred',
      targetWarmth: 9.5,
      allowBareLegs: false,
    };
  return {
    temperature: t,
    outer: 'required',
    minOuterWarmth: 4,
    mid: 'required',
    targetWarmth: 11.5,
    allowBareLegs: false,
  };
}

const slotOf = (g: EngineGarment): Slot => category(g.category).slot;
const BARE_LEGS = new Set(['shorts', 'skirt', 'dress']);
const OPEN_SHOES = new Set(['sandals', 'heels']);
const COLD_ACCESSORIES = new Set(['scarf', 'beanie']);

/** Small seeded PRNG so suggestions can be reproduced in tests. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function daysSince(date: Date | string | null | undefined, now: Date) {
  if (!date) return Infinity;
  return (now.getTime() - new Date(date).getTime()) / 86_400_000;
}

function styleFit(g: EngineGarment, style: string): number {
  if (g.styles.includes(style)) return 1;
  const target = STYLE_FORMALITY[style] ?? 3;
  return Math.max(0, 1 - Math.abs(g.formality - target) / 3) * 0.6;
}

function matchesTrendColor(hex: string, trends: TrendInput[]) {
  for (const t of trends) {
    for (const c of t.colors)
      if (colorDistance(hex, c) < 12) return { trend: t, color: c };
  }
  return null;
}

/** How appealing a garment is on its own, used to bias sampling. */
function garmentWeight(
  g: EngineGarment,
  ctx: EngineContext,
  needs: WeatherNeeds,
  now: Date,
) {
  let w = 0.25;
  if (ctx.style) w += styleFit(g, ctx.style) * 1.5;
  else if (ctx.preferredStyles?.some((s) => g.styles.includes(s))) w += 0.5;
  if (g.seasons.includes(ctx.season)) w += 0.4;
  if (g.favorite) w += 0.2;
  const days = daysSince(g.lastWornAt, now);
  if (days < 2) w *= 0.3;
  else if (days < 5) w *= 0.7;
  if (ctx.trends?.length && matchesTrendColor(g.colorHex, ctx.trends)) w += 0.2;
  const slot = slotOf(g);
  if (!needs.allowBareLegs && BARE_LEGS.has(g.category)) w *= 0.25;
  if (
    needs.temperature >= 24 &&
    (slot === 'bottom' || slot === 'top') &&
    g.warmth >= 3
  )
    w *= 0.3;
  if (slot === 'outer' && g.warmth < needs.minOuterWarmth) w *= 0.3;
  if (ctx.rainy && g.waterproof) w += 0.4;
  return w * w;
}

function pick<T>(
  items: T[],
  weights: number[],
  random: () => number,
): T | undefined {
  const total = weights.reduce((s, w) => s + w, 0);
  if (!items.length || total <= 0) return undefined;
  let r = random() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

/** Scores a complete outfit (0-100) and explains why. */
export function scoreOutfit(
  garments: EngineGarment[],
  ctx: EngineContext,
): Suggestion {
  const now = ctx.now ?? new Date();
  const temperature = ctx.temperature ?? SEASON_TEMPERATURE[ctx.season];
  const needs = weatherNeeds(temperature);
  const reasons: Reason[] = [];
  const core = garments.filter((g) => slotOf(g) !== 'accessory');
  const bySlot = (s: Slot) => garments.filter((g) => slotOf(g) === s);
  const breakdown: Record<string, number> = {};

  // Style (30)
  const style = ctx.style ?? ctx.preferredStyles?.[0] ?? null;
  let styleScore = 0.7;
  if (style && core.length) {
    styleScore = core.reduce((s, g) => s + styleFit(g, style), 0) / core.length;
    if (ctx.style && styleScore >= 0.8)
      reasons.push({ key: 'styleMatch', args: { style } });
  }
  breakdown.style = styleScore;

  // Formality coherence (10)
  const formalities = core.map((g) => g.formality);
  const spread = formalities.length
    ? Math.max(...formalities) - Math.min(...formalities)
    : 0;
  const formalityScore = Math.max(0, 1 - Math.max(0, spread - 1) / 3);
  breakdown.formality = formalityScore;

  // Colour harmony (25)
  const colors = core.map((g) => g.colorHex);
  let pairs = 0;
  let sum = 0;
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      sum += harmony(colors[i], colors[j]);
      pairs++;
    }
  }
  let colorScore = pairs ? sum / pairs : 0.8;
  const accents: number[] = [];
  for (const c of colors.filter((c) => !isNeutral(c))) {
    const h = hexToHsl(c).h;
    if (
      !accents.some(
        (a) => Math.min(Math.abs(a - h), 360 - Math.abs(a - h)) < 25,
      )
    )
      accents.push(h);
  }
  if (accents.length > 2) colorScore *= 0.7;
  breakdown.color = colorScore;
  if (accents.length === 0 && colors.length)
    reasons.push({ key: 'neutralPalette' });
  else if (colorScore >= 0.8) {
    const accent = core.find((g) => !isNeutral(g.colorHex));
    reasons.push(
      accent
        ? { key: 'accentOnBase', args: { color: accent.colorHex } }
        : { key: 'colorHarmony' },
    );
  }

  // Patterns (5)
  const patterned = core.filter(
    (g) => !['solid', 'denim'].includes(g.pattern),
  ).length;
  const patternScore = patterned <= 1 ? 1 : patterned === 2 ? 0.5 : 0.1;
  breakdown.pattern = patternScore;

  // Weather (20)
  const outer = bySlot('outer');
  const mid = bySlot('mid');
  const warmthOf = (g: EngineGarment) =>
    slotOf(g) === 'shoes'
      ? g.warmth * 0.5
      : slotOf(g) === 'accessory'
        ? COLD_ACCESSORIES.has(g.category)
          ? g.warmth * 0.5
          : 0
        : g.warmth;
  const warmth = garments.reduce((s, g) => s + warmthOf(g), 0);
  let weatherScore = Math.max(0, 1 - Math.abs(warmth - needs.targetWarmth) / 6);
  const maxOuterWarmth = Math.max(0, ...outer.map((g) => g.warmth));
  if (
    needs.outer === 'required' &&
    (!outer.length || maxOuterWarmth < needs.minOuterWarmth)
  )
    weatherScore *= 0.4;
  if (needs.outer === 'avoid' && outer.length) weatherScore *= 0.6;
  if (needs.mid === 'required' && !mid.length) weatherScore *= 0.6;
  if (needs.mid === 'avoid' && mid.length) weatherScore *= 0.7;
  if (!needs.allowBareLegs && garments.some((g) => BARE_LEGS.has(g.category)))
    weatherScore *= 0.6;
  if (temperature < 15 && garments.some((g) => OPEN_SHOES.has(g.category)))
    weatherScore *= 0.6;
  if (ctx.rainy) {
    const covered = garments.some(
      (g) => g.waterproof && (slotOf(g) === 'outer' || slotOf(g) === 'shoes'),
    );
    if (covered) reasons.push({ key: 'rainReady' });
    else weatherScore *= 0.75;
    if (garments.some((g) => g.category === 'sandals')) weatherScore *= 0.5;
  }
  if (ctx.windy && outer.length)
    weatherScore = Math.min(1, weatherScore + 0.05);
  breakdown.weather = weatherScore;
  if (ctx.temperature != null && weatherScore >= 0.75) {
    const layers = [...mid, ...outer].map((g) => g.category);
    const temp = Math.round(temperature);
    reasons.push(
      layers.length
        ? { key: 'layersFor', args: { temp, layers } }
        : { key: 'lightFor', args: { temp } },
    );
  }

  // Season (5)
  const seasonScore = garments.length
    ? garments.filter((g) => g.seasons.includes(ctx.season)).length /
      garments.length
    : 0;
  breakdown.season = seasonScore;

  // Trends (5)
  let trendScore = 0;
  for (const g of garments) {
    const hit = ctx.trends?.length
      ? matchesTrendColor(g.colorHex, ctx.trends)
      : null;
    if (hit) {
      trendScore = Math.max(trendScore, 1);
      reasons.push({
        key: 'trendColor',
        args: { trend: hit.trend.name, garment: g.name, color: g.colorHex },
      });
      break;
    }
  }
  if (!trendScore && ctx.trends?.length) {
    const t = ctx.trends.find(
      (t) =>
        garments.some((g) => t.categories.includes(g.category)) ||
        (style && t.styles.includes(style)),
    );
    if (t) {
      trendScore = 0.6;
      reasons.push({ key: 'trendLine', args: { trend: t.name } });
    }
  }
  breakdown.trend = trendScore;

  // Freshness (5): rotate the wardrobe.
  const recent = garments.filter(
    (g) => daysSince(g.lastWornAt, now) < 3,
  ).length;
  const freshness = garments.length ? 1 - recent / garments.length : 1;
  breakdown.freshness = freshness;
  if (recent === 0 && garments.some((g) => g.lastWornAt))
    reasons.push({ key: 'fresh' });

  const raw =
    styleScore * 30 +
    formalityScore * 10 +
    colorScore * 25 +
    patternScore * 5 +
    weatherScore * 20 +
    seasonScore * 5 +
    trendScore * 5 +
    freshness * 5;
  const score = (raw / 105) * 100;

  return {
    garments,
    score: Math.round(score * 10) / 10,
    reasons: reasons
      .filter((r, i) => reasons.findIndex((x) => x.key === r.key) === i)
      .slice(0, 4),
    breakdown,
  };
}

/**
 * Builds complete outfits from a wardrobe by sampling plausible combinations
 * (weighted towards garments that suit the context) and keeping the best,
 * making sure the suggestions are different from each other.
 */
export function generateOutfits(
  wardrobe: EngineGarment[],
  ctx: EngineContext,
  count = 3,
  trials = 700,
): Suggestion[] {
  const random = ctx.random ?? Math.random;
  const now = ctx.now ?? new Date();
  const needs = weatherNeeds(ctx.temperature ?? SEASON_TEMPERATURE[ctx.season]);
  const exclude = new Set(ctx.excludeIds ?? []);
  const available = wardrobe.filter((g) => !exclude.has(g.id));
  const include = available.filter((g) => ctx.includeIds?.includes(g.id));
  const includedSlots = new Set(include.map(slotOf));

  const pool = (slot: Slot) => {
    const items = available.filter((g) => slotOf(g) === slot);
    return {
      items,
      weights: items.map((g) => garmentWeight(g, ctx, needs, now)),
    };
  };
  const pools = {
    top: pool('top'),
    mid: pool('mid'),
    outer: pool('outer'),
    bottom: pool('bottom'),
    onepiece: pool('onepiece'),
    shoes: pool('shoes'),
    accessory: pool('accessory'),
  };
  const canSeparates =
    pools.top.items.length > 0 && pools.bottom.items.length > 0;
  const canOnepiece = pools.onepiece.items.length > 0;
  if (!canSeparates && !canOnepiece) return [];

  const seen = new Map<string, Suggestion>();
  for (let i = 0; i < trials; i++) {
    const chosen: EngineGarment[] = [...include];
    const has = (slot: Slot) => chosen.some((g) => slotOf(g) === slot);
    const add = (slot: Slot) => {
      const g = pick(pools[slot].items, pools[slot].weights, random);
      if (g && !chosen.includes(g)) chosen.push(g);
    };

    const wantOnepiece =
      includedSlots.has('onepiece') ||
      (!includedSlots.has('top') &&
        !includedSlots.has('bottom') &&
        canOnepiece &&
        (!canSeparates ||
          random() <
            Math.min(
              0.5,
              pools.onepiece.items.length / (pools.top.items.length + 1),
            )));
    if (wantOnepiece) {
      if (!has('onepiece')) add('onepiece');
      const piece = chosen.find((g) => slotOf(g) === 'onepiece');
      if (piece?.category === 'suit' && !has('top')) add('top');
    } else {
      if (!has('top')) add('top');
      if (!has('bottom')) add('bottom');
    }

    const midChance = {
      avoid: 0.05,
      optional: 0.35,
      preferred: 0.75,
      required: 1,
    }[needs.mid];
    if (!has('mid') && random() < midChance) add('mid');
    const outerChance = { avoid: 0.05, optional: 0.4, required: 1 }[
      needs.outer
    ];
    if (!has('outer') && random() < outerChance) add('outer');
    if (!has('shoes')) add('shoes');

    // Accessories: something warm when it is cold, otherwise maybe one finishing touch.
    const accessories = pools.accessory.items.filter(
      (g) => !chosen.includes(g),
    );
    if (needs.temperature < 8) {
      const warm = accessories.filter((g) => COLD_ACCESSORIES.has(g.category));
      const g = pick(
        warm,
        warm.map(() => 1),
        random,
      );
      if (g) chosen.push(g);
    }
    if (random() < 0.5) {
      const options = accessories.filter(
        (g) =>
          !chosen.includes(g) &&
          !COLD_ACCESSORIES.has(g.category) &&
          (g.category !== 'tie' ||
            (ctx.style && ['formal', 'business'].includes(ctx.style))),
      );
      const g = pick(
        options,
        options.map((o) => garmentWeight(o, ctx, needs, now)),
        random,
      );
      if (g) chosen.push(g);
    }

    const key = chosen
      .map((g) => g.id)
      .sort()
      .join('|');
    if (!seen.has(key)) seen.set(key, scoreOutfit(chosen, ctx));
  }

  const ranked = [...seen.values()].sort((a, b) => b.score - a.score);
  const result: Suggestion[] = [];
  // Prefer suggestions that share at most half of their garments with the ones already picked.
  // The piece that defines a look: the dress/jumpsuit, else the bottom.
  const bodyOf = (s: Suggestion) =>
    s.garments.find((g) => slotOf(g) === 'onepiece')?.id ??
    s.garments.find((g) => slotOf(g) === 'bottom')?.id;
  const passes: [number, boolean][] = [
    [0.5, true],
    [0.5, false],
    [0.75, false],
    [1, false],
  ];
  for (const [maxOverlap, distinctBody] of passes) {
    for (const s of ranked) {
      if (result.length >= count) break;
      if (result.includes(s)) continue;
      if (distinctBody && result.some((r) => bodyOf(r) === bodyOf(s))) continue;
      const ids = new Set(s.garments.map((g) => g.id));
      const overlap = Math.max(
        0,
        ...result.map(
          (r) =>
            r.garments.filter((g) => ids.has(g.id)).length /
            Math.max(ids.size, r.garments.length),
        ),
      );
      if (overlap <= maxOverlap) result.push(s);
    }
  }
  return result.map((s) => ({ ...s, garments: orderGarments(s.garments) }));
}

const SLOT_ORDER: Slot[] = [
  'outer',
  'mid',
  'top',
  'onepiece',
  'bottom',
  'shoes',
  'accessory',
];
export function orderGarments<T extends EngineGarment>(garments: T[]): T[] {
  return [...garments].sort(
    (a, b) => SLOT_ORDER.indexOf(slotOf(a)) - SLOT_ORDER.indexOf(slotOf(b)),
  );
}
