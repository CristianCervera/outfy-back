import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityAction, ActivityLog } from './activity.entity.js';

@Injectable()
export class ActivityService {
  private readonly logger = new Logger(ActivityService.name);

  constructor(
    @InjectRepository(ActivityLog)
    private readonly logs: Repository<ActivityLog>,
  ) {}

  /** Never lets a logging failure break the request that triggered it. */
  async log(
    user: { id: string; email: string } | null,
    action: ActivityAction,
    details?: string,
  ): Promise<void> {
    try {
      await this.logs.insert({
        userId: user?.id ?? null,
        userLabel: user?.email ?? 'sistema',
        action,
        details: details?.slice(0, 500) ?? null,
      });
    } catch (error) {
      this.logger.warn(
        `No se pudo registrar la actividad ${action}: ${String(error)}`,
      );
    }
  }

  list(opts: {
    userId?: string;
    action?: string;
    limit: number;
    before?: Date;
  }) {
    const qb = this.logs
      .createQueryBuilder('l')
      .orderBy('l.createdAt', 'DESC')
      .take(opts.limit);
    if (opts.userId) qb.andWhere('l.userId = :userId', { userId: opts.userId });
    if (opts.action) qb.andWhere('l.action = :action', { action: opts.action });
    if (opts.before)
      qb.andWhere('l.createdAt < :before', { before: opts.before });
    return qb.getMany();
  }
}
