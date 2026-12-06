import { t } from '@nestjs/i18n';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service.js';
import { colorName } from '../colors/color-utils.js';
import { User } from '../users/user.entity.js';
import { CATEGORIES, category, defaultSeasons } from './catalog.js';
import { Garment } from './garment.entity.js';
import {
  CreateGarmentDto,
  ListGarmentsQuery,
  UpdateGarmentDto,
} from './garments.dto.js';
import { StorageService } from './storage.service.js';

@Injectable()
export class GarmentsService {
  constructor(
    @InjectRepository(Garment) private readonly garments: Repository<Garment>,
    private readonly storage: StorageService,
    private readonly activity: ActivityService,
  ) {}

  list(ownerId: string, query: ListGarmentsQuery = {}) {
    const qb = this.garments
      .createQueryBuilder('g')
      .where('g.ownerId = :ownerId', { ownerId })
      .orderBy('g.createdAt', 'DESC');
    if (query.category)
      qb.andWhere('g.category = :category', { category: query.category });
    if (query.slot) {
      const codes = CATEGORIES.filter((c) => c.slot === query.slot).map(
        (c) => c.code,
      );
      qb.andWhere('g.category IN (:...codes)', {
        codes: codes.length ? codes : ['-'],
      });
    }
    if (query.style)
      qb.andWhere(':style = ANY(g.styles)', { style: query.style });
    if (query.season)
      qb.andWhere(':season = ANY(g.seasons)', { season: query.season });
    if (query.favorite) qb.andWhere('g.favorite = true');
    if (query.search) {
      qb.andWhere(
        '(g.name ILIKE :s OR g.brand ILIKE :s OR g.colorName ILIKE :s)',
        {
          s: `%${query.search.replace(/[%_]/g, '\\$&')}%`,
        },
      );
    }
    return qb.getMany();
  }

  async get(ownerId: string, id: string) {
    const garment = await this.garments.findOneBy({ id, ownerId });
    if (!garment) throw new NotFoundException(t('errors.garmentNotFound'));
    return garment;
  }

  findMany(ownerId: string, ids: string[]) {
    return ids.length
      ? this.garments.findBy({ ownerId, id: In(ids) })
      : Promise.resolve([]);
  }

  async create(user: User, dto: CreateGarmentDto) {
    const info = category(dto.category);
    const warmth = dto.warmth ?? info.warmth;
    const photo = dto.imageUrl
      ? await this.storage.assertOwnedUrl(user.id, dto.imageUrl)
      : null;
    const garment = await this.garments.save(
      this.garments.create({
        ownerId: user.id,
        name: dto.name.trim(),
        category: dto.category,
        colorHex: dto.colorHex,
        colorName: colorName(dto.colorHex),
        secondaryColorHex: dto.secondaryColorHex ?? null,
        palette: dto.palette ?? [dto.colorHex],
        pattern: dto.pattern ?? 'solid',
        styles: dto.styles?.length ? dto.styles : info.styles,
        seasons: dto.seasons?.length ? dto.seasons : defaultSeasons(warmth),
        warmth,
        formality: dto.formality ?? info.formality,
        waterproof: dto.waterproof ?? !!info.waterproof,
        brand: dto.brand?.trim() || null,
        notes: dto.notes?.trim() || null,
        imageUrl: photo?.imageUrl ?? null,
        thumbUrl: photo?.thumbUrl ?? null,
        cutoutUrl: dto.useCutout === false ? null : (photo?.cutoutUrl ?? null),
        cutoutThumbUrl:
          dto.useCutout === false ? null : (photo?.cutoutThumbUrl ?? null),
        favorite: dto.favorite ?? false,
      }),
    );
    await this.activity.log(
      user,
      'GARMENT_CREATED',
      `${garment.name} (${info.label})`,
    );
    return garment;
  }

  async update(user: User, id: string, dto: UpdateGarmentDto) {
    const current = await this.get(user.id, id);
    const changes: Partial<Garment> = {};
    const copy = [
      'category',
      'secondaryColorHex',
      'palette',
      'pattern',
      'styles',
      'seasons',
      'warmth',
      'formality',
      'waterproof',
      'favorite',
    ] as const;
    for (const key of copy) {
      if (dto[key] !== undefined)
        (changes as Record<string, unknown>)[key] = dto[key];
    }
    if (dto.name !== undefined) changes.name = dto.name.trim();
    if (dto.brand !== undefined) changes.brand = dto.brand?.trim() || null;
    if (dto.notes !== undefined) changes.notes = dto.notes?.trim() || null;
    if (dto.colorHex !== undefined) {
      changes.colorHex = dto.colorHex;
      changes.colorName = colorName(dto.colorHex);
    }
    const photoChanged =
      dto.imageUrl !== undefined && dto.imageUrl !== current.imageUrl;
    if (photoChanged || dto.useCutout !== undefined) {
      const url = photoChanged ? dto.imageUrl : current.imageUrl;
      const photo = url
        ? await this.storage.assertOwnedUrl(user.id, url)
        : null;
      if (photoChanged) {
        changes.imageUrl = photo?.imageUrl ?? null;
        changes.thumbUrl = photo?.thumbUrl ?? null;
      }
      const useCutout = dto.useCutout ?? !!current.cutoutUrl;
      changes.cutoutUrl = useCutout ? (photo?.cutoutUrl ?? null) : null;
      changes.cutoutThumbUrl = useCutout
        ? (photo?.cutoutThumbUrl ?? null)
        : null;
    }

    const result = await this.garments.update(
      { id, ownerId: user.id },
      changes,
    );
    if (!result.affected)
      throw new NotFoundException(t('errors.garmentNotFound'));
    if (photoChanged) await this.storage.remove(current.imageUrl);
    // Toggling favourite is too frequent to be worth logging.
    if (Object.keys(changes).some((k) => k !== 'favorite')) {
      await this.activity.log(user, 'GARMENT_UPDATED', current.name);
    }
    return this.get(user.id, id);
  }

  async remove(user: User, id: string) {
    const garment = await this.get(user.id, id);
    const result = await this.garments.delete({ id, ownerId: user.id });
    if (!result.affected)
      throw new NotFoundException(t('errors.garmentNotFound'));
    await this.storage.remove(garment.imageUrl);
    await this.activity.log(user, 'GARMENT_DELETED', garment.name);
  }

  async markWorn(ownerId: string, ids: string[], when = new Date()) {
    if (!ids.length) return;
    await this.garments
      .createQueryBuilder()
      .update()
      .set({ timesWorn: () => '"timesWorn" + 1', lastWornAt: when })
      .where('ownerId = :ownerId AND id IN (:...ids)', { ownerId, ids })
      .execute();
  }

  async stats(ownerId: string) {
    const rows = await this.garments
      .createQueryBuilder('g')
      .select('g.category', 'category')
      .addSelect('COUNT(*)', 'n')
      .where('g.ownerId = :ownerId', { ownerId })
      .groupBy('g.category')
      .getRawMany<{ category: string; n: string }>();
    const bySlot: Record<string, number> = {};
    for (const r of rows) {
      const slot = category(r.category).slot;
      bySlot[slot] = (bySlot[slot] ?? 0) + Number(r.n);
    }
    return { total: rows.reduce((s, r) => s + Number(r.n), 0), bySlot };
  }
}
