import { I18nContext, t } from '@nestjs/i18n';
import {
  Injectable,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service.js';
import type { Season } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import { DEFAULT_TRENDS } from './default-trends.js';
import { Trend } from './trend.entity.js';
import { TrendDto } from './trends.dto.js';

@Injectable()
export class TrendsService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(Trend) private readonly trends: Repository<Trend>,
    private readonly activity: ActivityService,
    private readonly i18nContext: I18nContext,
  ) {}

  /** The trend with `name` and `description` in the request's language. */
  localize(trend: Trend): Trend {
    if (this.i18nContext.locale !== 'en') return trend;
    return {
      ...trend,
      name: trend.nameEn || trend.name,
      description: trend.descriptionEn || trend.description,
    };
  }

  async onApplicationBootstrap() {
    if ((await this.trends.count()) === 0)
      await this.trends.insert(DEFAULT_TRENDS);
  }

  list() {
    return this.trends.find({
      order: { active: 'DESC', season: 'ASC', name: 'ASC' },
    });
  }

  forSeason(season: Season) {
    return this.trends.find({
      where: { active: true, season: In([season, 'all']) },
    });
  }

  async create(admin: User, dto: TrendDto) {
    const trend = await this.trends.save(this.trends.create(normalize(dto)));
    await this.activity.log(admin, 'TREND_CHANGED', `+ ${trend.name}`);
    return trend;
  }

  async update(admin: User, id: string, dto: Partial<TrendDto>) {
    const result = await this.trends.update({ id }, normalize(dto));
    if (!result.affected)
      throw new NotFoundException(t('errors.trendNotFound'));
    const trend = await this.trends.findOneByOrFail({ id });
    await this.activity.log(admin, 'TREND_CHANGED', `~ ${trend.name}`);
    return trend;
  }

  async remove(admin: User, id: string) {
    const trend = await this.trends.findOneBy({ id });
    if (!trend) throw new NotFoundException(t('errors.trendNotFound'));
    await this.trends.delete({ id });
    await this.activity.log(admin, 'TREND_CHANGED', `- ${trend.name}`);
  }
}

function normalize<T extends Partial<TrendDto>>(dto: T): T {
  return {
    ...dto,
    ...(dto.colors && { colors: dto.colors.map((c) => c.toLowerCase()) }),
  };
}
