import { t } from '@nestjs/i18n';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ActivityService } from '../activity/activity.service.js';
import { rethrowUnique } from '../common/db-errors.js';
import { Role } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import {
  ChangePasswordDto,
  LoginDto,
  RegisterDto,
  UpdateProfileDto,
} from './auth.dto.js';
import { PasswordService } from './password.service.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwords: PasswordService,
    private readonly jwt: JwtService,
    private readonly activity: ActivityService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await this.passwords.hash(dto.password);
    let user: User;
    try {
      user = await this.users.save(
        this.users.create({
          name: dto.name.trim(),
          email: dto.email,
          passwordHash,
          role: Role.USER,
          fashionPreference: dto.fashionPreference ?? null,
          lastLoginAt: new Date(),
        }),
      );
    } catch (error) {
      rethrowUnique(error, t('errors.emailTaken'));
    }
    await this.activity.log(user, 'REGISTER');
    return this.session(user);
  }

  async login(dto: LoginDto) {
    const found = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email })
      .getOne();
    const ok = await this.passwords.verify(dto.password, found?.passwordHash);
    if (!found || !ok) {
      throw new UnauthorizedException(t('errors.badCredentials'));
    }
    if (!found.active) {
      throw new UnauthorizedException(t('errors.accountDisabled'));
    }
    await this.users.update({ id: found.id }, { lastLoginAt: new Date() });
    await this.activity.log(found, 'LOGIN');
    const user = await this.users.findOneByOrFail({ id: found.id });
    return this.session(user);
  }

  async updateProfile(user: User, dto: UpdateProfileDto) {
    await this.users.update(
      { id: user.id },
      {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.city !== undefined && { city: dto.city }),
        ...(dto.latitude !== undefined && { latitude: dto.latitude }),
        ...(dto.longitude !== undefined && { longitude: dto.longitude }),
        ...(dto.fashionPreference !== undefined && {
          fashionPreference: dto.fashionPreference,
        }),
        ...(dto.preferredStyles !== undefined && {
          preferredStyles: dto.preferredStyles,
        }),
      },
    );
    await this.activity.log(user, 'PROFILE_UPDATED');
    return this.users.findOneByOrFail({ id: user.id });
  }

  async changePassword(user: User, dto: ChangePasswordDto) {
    const found = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.id = :id', { id: user.id })
      .getOneOrFail();
    if (
      !(await this.passwords.verify(dto.currentPassword, found.passwordHash))
    ) {
      throw new UnauthorizedException(t('errors.wrongPassword'));
    }
    await this.users.update(
      { id: user.id },
      { passwordHash: await this.passwords.hash(dto.newPassword) },
    );
    await this.activity.log(user, 'PROFILE_UPDATED', 'password');
  }

  private async session(user: User) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      role: user.role,
    });
    return { accessToken, user };
  }
}
