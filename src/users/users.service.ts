import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service.js';
import { PasswordService } from '../auth/password.service.js';
import { rethrowUnique } from '../common/db-errors.js';
import { Role } from '../common/enums.js';
import { Garment } from '../garments/garment.entity.js';
import { Outfit } from '../outfits/outfit.entity.js';
import { User } from './user.entity.js';
import { CreateUserDto, ListUsersQuery, UpdateUserDto } from './users.dto.js';

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly passwords: PasswordService,
    private readonly activity: ActivityService,
    private readonly config: ConfigService,
  ) {}

  /** Creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD if none exists. */
  async onApplicationBootstrap() {
    const admins = await this.users.countBy({ role: Role.ADMIN });
    if (admins > 0) return;
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD');
    if (!email || !password) {
      this.logger.warn(
        'No hay ningún administrador. Define ADMIN_EMAIL y ADMIN_PASSWORD para crearlo al arrancar.',
      );
      return;
    }
    const existing = await this.users.findOneBy({ email });
    if (existing) {
      await this.users.update(
        { id: existing.id },
        { role: Role.ADMIN, active: true },
      );
    } else {
      await this.users.insert({
        name: this.config.get('ADMIN_NAME', 'Administrador'),
        email,
        passwordHash: await this.passwords.hash(password),
        role: Role.ADMIN,
      });
    }
    this.logger.log(`Administrador inicial listo: ${email}`);
  }

  async list(query: ListUsersQuery) {
    const qb = this.users
      .createQueryBuilder('u')
      .orderBy('u.createdAt', 'DESC')
      .skip((query.page - 1) * query.pageSize)
      .take(query.pageSize);
    if (query.search) {
      qb.andWhere('(u.name ILIKE :s OR u.email ILIKE :s)', {
        s: `%${query.search.replace(/[%_]/g, '\\$&')}%`,
      });
    }
    if (query.role) qb.andWhere('u.role = :role', { role: query.role });
    if (query.status)
      qb.andWhere('u.active = :active', { active: query.status === 'active' });

    const [items, total] = await qb.getManyAndCount();
    const counts = await this.countsFor(items.map((u) => u.id));
    return {
      items: items.map((u) => ({ ...u, ...counts.get(u.id) })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(id: string) {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    const counts = await this.countsFor([id]);
    return { ...user, ...counts.get(id) };
  }

  async create(admin: User, dto: CreateUserDto) {
    let user: User;
    try {
      user = await this.users.save(
        this.users.create({
          name: dto.name.trim(),
          email: dto.email,
          role: dto.role,
          active: dto.active ?? true,
          passwordHash: await this.passwords.hash(dto.password),
        }),
      );
    } catch (error) {
      rethrowUnique(error, 'Ya existe una cuenta con ese email');
    }
    await this.activity.log(
      admin,
      'USER_CREATED',
      `${user.email} (${user.role})`,
    );
    return this.get(user.id);
  }

  async update(admin: User, id: string, dto: UpdateUserDto) {
    const demotingOrDisabling =
      (dto.role !== undefined && dto.role !== Role.ADMIN) ||
      dto.active === false;
    if (id === admin.id && demotingOrDisabling) {
      throw new BadRequestException(
        'No puedes quitarte el rol de administrador ni desactivar tu propia cuenta',
      );
    }
    const changes: Partial<User> = {
      ...(dto.name !== undefined && { name: dto.name.trim() }),
      ...(dto.email !== undefined && { email: dto.email }),
      ...(dto.role !== undefined && { role: dto.role }),
      ...(dto.active !== undefined && { active: dto.active }),
      ...(dto.password && {
        passwordHash: await this.passwords.hash(dto.password),
      }),
    };

    await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(User);
      const target = await repo.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!target) throw new NotFoundException('Usuario no encontrado');
      if (target.role === Role.ADMIN && demotingOrDisabling) {
        await this.assertAnotherActiveAdmin(repo, id);
      }
      try {
        if (Object.keys(changes).length) await repo.update({ id }, changes);
      } catch (error) {
        rethrowUnique(error, 'Ya existe una cuenta con ese email');
      }
    });

    const fields = Object.keys(dto)
      .map((k) => (k === 'password' ? 'contraseña' : k))
      .join(', ');
    const updated = await this.get(id);
    await this.activity.log(
      admin,
      'USER_UPDATED',
      `${updated.email}: ${fields}`,
    );
    return updated;
  }

  async remove(admin: User, id: string) {
    if (id === admin.id) {
      throw new BadRequestException('No puedes eliminar tu propia cuenta');
    }
    const email = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(User);
      const target = await repo.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!target) throw new NotFoundException('Usuario no encontrado');
      if (target.role === Role.ADMIN)
        await this.assertAnotherActiveAdmin(repo, id);
      await repo.delete({ id });
      return target.email;
    });
    await this.activity.log(admin, 'USER_DELETED', email);
  }

  async stats() {
    const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const [users, active, admins, newUsers, activeLast30, garments, outfits] =
      await Promise.all([
        this.users.count(),
        this.users.countBy({ active: true }),
        this.users.countBy({ role: Role.ADMIN }),
        this.users
          .createQueryBuilder('u')
          .where('u.createdAt >= :since', { since })
          .getCount(),
        this.users
          .createQueryBuilder('u')
          .where('u.lastLoginAt >= :since', { since })
          .getCount(),
        this.dataSource.getRepository(Garment).count(),
        this.dataSource.getRepository(Outfit).count(),
      ]);
    const signups: { day: string; count: string }[] = await this.users
      .createQueryBuilder('u')
      .select(`to_char(date_trunc('day', u.createdAt), 'YYYY-MM-DD')`, 'day')
      .addSelect('COUNT(*)', 'count')
      .where('u.createdAt >= :since', { since })
      .groupBy('day')
      .orderBy('day')
      .getRawMany();
    return {
      users,
      active,
      inactive: users - active,
      admins,
      newUsersLast30Days: newUsers,
      activeLast30Days: activeLast30,
      garments,
      outfits,
      signups: signups.map((s) => ({ day: s.day, count: Number(s.count) })),
    };
  }

  private async assertAnotherActiveAdmin(
    repo: Repository<User>,
    excludingId: string,
  ) {
    const others = await repo
      .createQueryBuilder('u')
      .setLock('pessimistic_write')
      .where('u.role = :role AND u.active = true AND u.id <> :id', {
        role: Role.ADMIN,
        id: excludingId,
      })
      .getCount();
    if (others === 0) {
      throw new BadRequestException(
        'Debe quedar al menos un administrador activo',
      );
    }
  }

  private async countsFor(ids: string[]) {
    const map = new Map<
      string,
      { garmentCount: number; outfitCount: number }
    >();
    if (!ids.length) return map;
    ids.forEach((id) => map.set(id, { garmentCount: 0, outfitCount: 0 }));
    const [g, o] = await Promise.all([
      this.dataSource
        .getRepository(Garment)
        .createQueryBuilder('g')
        .select('g.ownerId', 'id')
        .addSelect('COUNT(*)', 'n')
        .where('g.ownerId IN (:...ids)', { ids })
        .groupBy('g.ownerId')
        .getRawMany<{ id: string; n: string }>(),
      this.dataSource
        .getRepository(Outfit)
        .createQueryBuilder('o')
        .select('o.ownerId', 'id')
        .addSelect('COUNT(*)', 'n')
        .where('o.ownerId IN (:...ids)', { ids })
        .groupBy('o.ownerId')
        .getRawMany<{ id: string; n: string }>(),
    ]);
    g.forEach((r) => (map.get(r.id)!.garmentCount = Number(r.n)));
    o.forEach((r) => (map.get(r.id)!.outfitCount = Number(r.n)));
    return map;
  }
}
