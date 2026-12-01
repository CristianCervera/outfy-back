import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import { TrendDto, UpdateTrendDto } from './trends.dto.js';
import { TrendsService } from './trends.service.js';

@Controller()
export class TrendsController {
  constructor(private readonly trends: TrendsService) {}

  @Get('trends')
  async active() {
    return (await this.trends.list())
      .filter((t) => t.active)
      .map((t) => this.trends.localize(t));
  }

  @Roles(Role.ADMIN)
  @Get('admin/trends')
  list() {
    return this.trends.list();
  }

  @Roles(Role.ADMIN)
  @Post('admin/trends')
  create(@CurrentUser() admin: User, @Body() dto: TrendDto) {
    return this.trends.create(admin, dto);
  }

  @Roles(Role.ADMIN)
  @Patch('admin/trends/:id')
  update(
    @CurrentUser() admin: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTrendDto,
  ) {
    return this.trends.update(admin, id, dto);
  }

  @Roles(Role.ADMIN)
  @Delete('admin/trends/:id')
  @HttpCode(204)
  remove(@CurrentUser() admin: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.trends.remove(admin, id);
  }
}
