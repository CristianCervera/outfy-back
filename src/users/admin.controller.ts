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
  Query,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { ActivityService } from '../activity/activity.service.js';
import { CurrentUser, Roles } from '../common/decorators.js';
import { Role } from '../common/enums.js';
import { User } from './user.entity.js';
import { CreateUserDto, ListUsersQuery, UpdateUserDto } from './users.dto.js';
import { UsersService } from './users.service.js';

class ActivityQuery {
  @IsOptional()
  @IsUUID()
  userId?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @Type(() => Date)
  before?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 50;
}

@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly users: UsersService,
    private readonly activity: ActivityService,
  ) {}

  @Get('stats')
  stats() {
    return this.users.stats();
  }

  @Get('users')
  list(@Query() query: ListUsersQuery) {
    return this.users.list(query);
  }

  @Get('users/:id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.get(id);
  }

  @Post('users')
  create(@CurrentUser() admin: User, @Body() dto: CreateUserDto) {
    return this.users.create(admin, dto);
  }

  @Patch('users/:id')
  update(
    @CurrentUser() admin: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(admin, id, dto);
  }

  @Delete('users/:id')
  @HttpCode(204)
  remove(@CurrentUser() admin: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.users.remove(admin, id);
  }

  @Get('activity')
  listActivity(@Query() query: ActivityQuery) {
    return this.activity.list(query);
  }
}
