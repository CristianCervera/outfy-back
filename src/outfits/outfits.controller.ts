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
import {
  IsIn,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { CurrentUser } from '../common/decorators.js';
import { STYLES } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import {
  CreateOutfitDto,
  EvaluateOutfitDto,
  GenerateOutfitsDto,
  UpdateOutfitDto,
} from './outfits.dto.js';
import { OutfitsService } from './outfits.service.js';

class TodayQuery {
  @IsOptional() @Type(() => Number) @IsLatitude() lat?: number;
  @IsOptional() @Type(() => Number) @IsLongitude() lon?: number;
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-40)
  @Max(55)
  temperature?: number;
  @IsOptional() @IsIn(STYLES) style?: string;
}

@Controller()
export class OutfitsController {
  constructor(private readonly outfits: OutfitsService) {}

  /** "¿Qué me pongo hoy?" */
  @Get('today')
  today(@CurrentUser() user: User, @Query() q: TodayQuery) {
    return this.outfits.today(user, {
      latitude: q.lat,
      longitude: q.lon,
      temperature: q.temperature,
      style: q.style,
    });
  }

  @Get('outfits')
  list(@CurrentUser() user: User) {
    return this.outfits.list(user.id);
  }

  @Post('outfits/generate')
  @HttpCode(200)
  generate(@CurrentUser() user: User, @Body() dto: GenerateOutfitsDto) {
    return this.outfits.generate(user, dto);
  }

  @Post('outfits/evaluate')
  @HttpCode(200)
  evaluate(@CurrentUser() user: User, @Body() dto: EvaluateOutfitDto) {
    return this.outfits.evaluate(user, dto);
  }

  @Get('outfits/:id')
  get(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.outfits.get(user.id, id);
  }

  @Post('outfits')
  create(@CurrentUser() user: User, @Body() dto: CreateOutfitDto) {
    return this.outfits.create(user, dto);
  }

  @Patch('outfits/:id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOutfitDto,
  ) {
    return this.outfits.update(user, id, dto);
  }

  @Post('outfits/:id/wear')
  @HttpCode(200)
  wear(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.outfits.wear(user, id);
  }

  @Delete('outfits/:id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.outfits.remove(user, id);
  }
}
