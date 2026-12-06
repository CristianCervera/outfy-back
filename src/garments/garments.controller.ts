import { I18nContext, I18nService, t } from '@nestjs/i18n';
import { IsString, Matches } from 'class-validator';
import { inspirationById } from '../inspiration/catalog.js';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, Public } from '../common/decorators.js';
import { PATTERNS, SEASONS, STYLES } from '../common/enums.js';
import { User } from '../users/user.entity.js';
import { CATEGORIES } from './catalog.js';
import {
  CreateGarmentDto,
  ListGarmentsQuery,
  UpdateGarmentDto,
} from './garments.dto.js';
import { GarmentsService } from './garments.service.js';
import { StorageService } from './storage.service.js';

const MAX_UPLOAD = 15 * 1024 * 1024;

class FromInspirationDto {
  @IsString()
  @Matches(/^inspo-[a-z0-9-]+$/)
  id: string;
}

@Controller('garments')
export class GarmentsController {
  constructor(
    private readonly garments: GarmentsService,
    private readonly storage: StorageService,
    private readonly i18n: I18nService,
    private readonly i18nContext: I18nContext,
  ) {}

  /** Categories, styles, seasons and patterns, so the client never hard-codes them. */
  @Public()
  @Get('catalog')
  catalog() {
    return {
      categories: CATEGORIES.map((c) => ({
        ...c,
        label: this.i18n.translate(`categories.${c.code}`),
      })),
      styles: STYLES,
      seasons: SEASONS,
      patterns: PATTERNS,
    };
  }

  @Get()
  list(@CurrentUser() user: User, @Query() query: ListGarmentsQuery) {
    return this.garments.list(user.id, query);
  }

  @Get('stats')
  stats(@CurrentUser() user: User) {
    return this.garments.stats(user.id);
  }

  /**
   * Uploads a photo (camera or gallery), stores it resized and returns the
   * colours detected, so the client can prefill the garment form.
   */
  @Post('photo')
  @UseInterceptors(
    FileInterceptor('image', { limits: { fileSize: MAX_UPLOAD, files: 1 } }),
  )
  uploadPhoto(
    @CurrentUser() user: User,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file?.buffer?.length)
      throw new BadRequestException(t('errors.imageRequired'));
    if (!file.mimetype.startsWith('image/'))
      throw new BadRequestException(t('errors.notAnImage'));
    return this.storage.storePhoto(user.id, file.buffer);
  }

  @Get(':id')
  get(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.garments.get(user.id, id);
  }

  /** Adds a suggested catalogue garment to the user's wardrobe ("I have something like this"). */
  @Post('from-inspiration')
  fromInspiration(@CurrentUser() user: User, @Body() dto: FromInspirationDto) {
    const lang = this.i18nContext.locale === 'en' ? 'en' : 'es';
    const item = inspirationById(dto.id, 'any', lang);
    if (!item) throw new NotFoundException(t('errors.garmentNotFound'));
    return this.garments.create(user, {
      name: item.name,
      category: item.category,
      colorHex: item.colorHex,
      secondaryColorHex: item.secondaryColorHex,
      palette: item.palette,
      pattern: item.pattern,
      styles: item.styles,
      seasons: item.seasons,
      warmth: item.warmth,
      formality: item.formality,
      waterproof: item.waterproof,
    });
  }

  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateGarmentDto) {
    return this.garments.create(user, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGarmentDto,
  ) {
    return this.garments.update(user, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.garments.remove(user, id);
  }
}
