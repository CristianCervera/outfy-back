import { I18nContext, I18nService, t } from '@nestjs/i18n';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service.js';
import { category, type Slot } from '../garments/catalog.js';
import { Garment } from '../garments/garment.entity.js';
import {
  inspirationGarments,
  type InspirationGarment,
} from '../inspiration/catalog.js';
import { GarmentsService } from '../garments/garments.service.js';
import { User } from '../users/user.entity.js';
import { ContextService } from './context.service.js';
import {
  generateOutfits,
  orderGarments,
  scoreOutfit,
  Suggestion,
} from './outfit-engine.js';
import { renderReason } from './reasons.js';
import { Outfit } from './outfit.entity.js';
import {
  CreateOutfitDto,
  EvaluateOutfitDto,
  GenerateOutfitsDto,
  UpdateOutfitDto,
} from './outfits.dto.js';

@Injectable()
export class OutfitsService {
  constructor(
    @InjectRepository(Outfit) private readonly outfits: Repository<Outfit>,
    private readonly dataSource: DataSource,
    private readonly garments: GarmentsService,
    private readonly context: ContextService,
    private readonly activity: ActivityService,
    private readonly i18n: I18nService,
    private readonly i18nContext: I18nContext,
  ) {}

  /**
   * The garments outfits are built from: the user's own, plus catalogue
   * suggestions for every kind of garment the wardrobe has none of (all of
   * them when it is empty). Owned garments always win where they exist.
   */
  private pool(user: User, wardrobe: Garment[], useInspiration: boolean) {
    if (!useInspiration)
      return {
        garments: wardrobe as (Garment | InspirationGarment)[],
        source: 'wardrobe' as const,
      };
    const owned = new Set<Slot>(wardrobe.map((g) => category(g.category).slot));
    const hasSeparates = owned.has('top') && owned.has('bottom');
    const missing = (slot: Slot) => {
      if (owned.has(slot)) return false;
      // Someone with tops and bottoms doesn't need a dress to get dressed.
      if (slot === 'onepiece') return !hasSeparates;
      return true;
    };
    const lang = this.i18nContext.locale === 'en' ? 'en' : 'es';
    const extra = inspirationGarments(user.fashionPreference, lang).filter(
      (g) => missing(category(g.category).slot),
    );
    const source = !wardrobe.length
      ? ('inspiration' as const)
      : extra.length
        ? ('mixed' as const)
        : ('wardrobe' as const);
    return { garments: [...wardrobe, ...extra], source };
  }

  /** A suggestion with its reasons as sentences in the request's language. */
  private present(s: Suggestion) {
    return { ...s, reasons: s.reasons.map((r) => renderReason(r, this.i18n)) };
  }

  async list(ownerId: string) {
    const outfits = await this.outfits.find({
      where: { ownerId },
      relations: { garments: true },
      order: { createdAt: 'DESC' },
    });
    return outfits.map((o) => ({ ...o, garments: orderGarments(o.garments) }));
  }

  async get(ownerId: string, id: string) {
    const outfit = await this.outfits.findOne({
      where: { id, ownerId },
      relations: { garments: true },
    });
    if (!outfit) throw new NotFoundException(t('errors.outfitNotFound'));
    return { ...outfit, garments: orderGarments(outfit.garments) };
  }

  async create(user: User, dto: CreateOutfitDto) {
    const garments = await this.ownedGarments(user.id, dto.garmentIds);
    const ctx = await this.context.resolve(user, { useWeather: false });
    const evaluation = scoreOutfit(garments, {
      season: ctx.season,
      style: dto.style,
      trends: ctx.trends,
    });
    const outfit = await this.outfits.save(
      this.outfits.create({
        ownerId: user.id,
        name: dto.name.trim(),
        style: dto.style ?? null,
        occasion: dto.occasion?.trim() || null,
        notes: dto.notes?.trim() || null,
        source: dto.source ?? 'manual',
        context: dto.context ?? null,
        favorite: dto.favorite ?? false,
        garments,
        score: evaluation.score,
        reasons: this.present(evaluation).reasons,
      }),
    );
    await this.activity.log(user, 'OUTFIT_CREATED', outfit.name);
    if (dto.wearNow) await this.wear(user, outfit.id);
    return this.get(user.id, outfit.id);
  }

  async update(user: User, id: string, dto: UpdateOutfitDto) {
    const outfit = await this.outfits.findOne({
      where: { id, ownerId: user.id },
      relations: { garments: true },
    });
    if (!outfit) throw new NotFoundException(t('errors.outfitNotFound'));
    if (dto.name !== undefined) outfit.name = dto.name.trim();
    if (dto.style !== undefined) outfit.style = dto.style;
    if (dto.occasion !== undefined)
      outfit.occasion = dto.occasion?.trim() || null;
    if (dto.notes !== undefined) outfit.notes = dto.notes?.trim() || null;
    if (dto.favorite !== undefined) outfit.favorite = dto.favorite;
    if (dto.garmentIds)
      outfit.garments = await this.ownedGarments(user.id, dto.garmentIds);
    if (dto.garmentIds || dto.style !== undefined) {
      const ctx = await this.context.resolve(user, { useWeather: false });
      const evaluation = scoreOutfit(outfit.garments, {
        season: ctx.season,
        style: outfit.style,
        trends: ctx.trends,
      });
      outfit.score = evaluation.score;
      outfit.reasons = this.present(evaluation).reasons;
    }
    // The many-to-many join table can only be rewritten through save(); the row is
    // scoped to the owner and still exists, as loaded just above.
    await this.outfits.save(outfit);
    return this.get(user.id, id);
  }

  async remove(user: User, id: string) {
    const outfit = await this.outfits.findOneBy({ id, ownerId: user.id });
    if (!outfit) throw new NotFoundException(t('errors.outfitNotFound'));
    await this.outfits.delete({ id, ownerId: user.id });
    await this.activity.log(user, 'OUTFIT_DELETED', outfit.name);
  }

  async wear(user: User, id: string) {
    const outfit = await this.get(user.id, id);
    const now = new Date();
    await this.dataSource.transaction(async (manager) => {
      await manager
        .createQueryBuilder()
        .update(Outfit)
        .set({ timesWorn: () => '"timesWorn" + 1', lastWornAt: now })
        .where('id = :id AND ownerId = :ownerId', { id, ownerId: user.id })
        .execute();
      if (outfit.garments.length) {
        await manager
          .createQueryBuilder()
          .update(Garment)
          .set({ timesWorn: () => '"timesWorn" + 1', lastWornAt: now })
          .where('ownerId = :ownerId AND id IN (:...ids)', {
            ownerId: user.id,
            ids: outfit.garments.map((g) => g.id),
          })
          .execute();
      }
    });
    await this.activity.log(user, 'OUTFIT_WORN', outfit.name);
    return this.get(user.id, id);
  }

  async generate(user: User, dto: GenerateOutfitsDto) {
    const wardrobe = await this.garments.list(user.id);
    const ctx = await this.context.resolve(user, dto);
    const pool = this.pool(user, wardrobe, dto.useInspiration !== false);
    const suggestions = generateOutfits(
      pool.garments,
      {
        style: dto.style,
        temperature: ctx.temperature,
        rainy: ctx.rainy,
        windy: ctx.windy,
        season: ctx.season,
        trends: ctx.trends,
        preferredStyles: user.preferredStyles,
        includeIds: dto.includeIds,
        excludeIds: dto.excludeIds,
      },
      dto.count,
    );
    const style = dto.style ? this.i18n.translate(`styles.${dto.style}`) : null;
    return {
      context: ctx,
      /** wardrobe: only the user's clothes; mixed: completed with suggestions; inspiration: all suggested. */
      source: pool.source,
      fashionPreference: user.fashionPreference,
      missing: missingPieces(wardrobe).map((key) =>
        this.i18n.translate(`missing.${key}`),
      ),
      suggestions: suggestions.map((s, i) => ({
        ...this.present(s),
        name: style
          ? capitalize(
              this.i18n.t('outfits.lookName', { args: { style, n: i + 1 } }),
            )
          : this.i18n.t('outfits.proposalName', { args: { n: i + 1 } }),
        style: dto.style ?? null,
      })),
    };
  }

  async evaluate(user: User, dto: EvaluateOutfitDto) {
    const garments = await this.ownedGarments(user.id, dto.garmentIds);
    const ctx = await this.context.resolve(user, { useWeather: false });
    return this.present(
      scoreOutfit(garments, {
        season: ctx.season,
        style: dto.style,
        temperature: dto.temperature,
        trends: ctx.trends,
      }),
    );
  }

  async today(
    user: User,
    opts: {
      latitude?: number;
      longitude?: number;
      temperature?: number;
      style?: string;
    },
  ) {
    const result = await this.generate(user, {
      ...opts,
      count: 4,
      useWeather: true,
    });
    const [outfit, ...alternatives] = result.suggestions;
    return {
      ...result.context,
      tips: tipsFor(
        result.context.temperature,
        result.context.rainy,
        result.context.weather?.max,
        result.context.weather?.min,
      ).map(([key, args]) => this.i18n.translate(`tips.${key}`, { args })),
      missing: result.missing,
      source: result.source,
      fashionPreference: result.fashionPreference,
      outfit: outfit
        ? { ...outfit, name: this.i18n.t('outfits.todayName') }
        : null,
      alternatives,
    };
  }

  private async ownedGarments(ownerId: string, ids: string[]) {
    const unique = [...new Set(ids)];
    const garments = await this.garments.findMany(ownerId, unique);
    if (garments.length !== unique.length) {
      throw new BadRequestException(t('errors.garmentsNotOwned'));
    }
    return garments;
  }
}

/** Catalog keys (`missing.*`) for the kinds of garment the wardrobe lacks. */
function missingPieces(wardrobe: Garment[]) {
  const has = (cats: string[]) =>
    wardrobe.some((g) => cats.includes(g.category));
  const missing: ('top' | 'bottom' | 'shoes' | 'outer')[] = [];
  if (
    !has(['tshirt', 'tank-top', 'shirt', 'blouse', 'polo']) &&
    !has(['dress', 'jumpsuit'])
  )
    missing.push('top');
  if (
    !has([
      'jeans',
      'trousers',
      'chinos',
      'joggers',
      'shorts',
      'skirt',
      'leggings',
    ]) &&
    !has(['dress', 'jumpsuit'])
  )
    missing.push('bottom');
  if (!has(['sneakers', 'shoes', 'loafers', 'boots', 'heels', 'sandals']))
    missing.push('shoes');
  if (
    !has([
      'jacket',
      'denim-jacket',
      'leather-jacket',
      'blazer',
      'coat',
      'puffer',
      'raincoat',
    ])
  )
    missing.push('outer');
  return missing;
}

/** Catalog keys (`tips.*`) and their values for the day's advice. */
function tipsFor(
  temperature: number | null,
  rainy: boolean,
  max?: number,
  min?: number,
) {
  const tips: [string, Record<string, unknown>?][] = [];
  if (temperature != null) {
    if (temperature < 5) tips.push(['veryCold']);
    else if (temperature < 12) tips.push(['cold']);
    else if (temperature > 28) tips.push(['hot']);
  }
  if (max != null && min != null && max - min >= 10) {
    tips.push(['layers', { min: Math.round(min), max: Math.round(max) }]);
  }
  if (rainy) tips.push(['rain']);
  return tips;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
