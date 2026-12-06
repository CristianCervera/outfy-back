import { i18nValidationMessage } from '@nestjs/i18n';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsHexColor,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PATTERNS, SEASONS, STYLES } from '../common/enums.js';
import { CATEGORY_CODES } from './catalog.js';

const lower = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.toLowerCase() : value;

export class CreateGarmentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name: string;

  @IsIn(CATEGORY_CODES, {
    message: i18nValidationMessage('errors.invalidCategory'),
  })
  category: string;

  @Transform(lower)
  @IsHexColor()
  @Matches(/^#[0-9a-f]{6}$/)
  colorHex: string;

  @IsOptional()
  @Transform(lower)
  @Matches(/^#[0-9a-f]{6}$/)
  secondaryColorHex?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @Matches(/^#[0-9a-f]{6}$/, { each: true })
  palette?: string[];

  @IsOptional()
  @IsIn(PATTERNS)
  pattern?: string;

  @IsOptional()
  @IsArray()
  @IsIn(STYLES, { each: true })
  styles?: string[];

  @IsOptional()
  @IsArray()
  @IsIn(SEASONS, { each: true })
  seasons?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(5)
  warmth?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  formality?: number;

  @IsOptional()
  @IsBoolean()
  waterproof?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brand?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  imageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  favorite?: boolean;

  /** Show the photo with the background removed (default) or the original photo. */
  @IsOptional()
  @IsBoolean()
  useCutout?: boolean;
}

export class UpdateGarmentDto implements Partial<CreateGarmentDto> {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) name?: string;
  @IsOptional() @IsIn(CATEGORY_CODES) category?: string;
  @IsOptional() @Transform(lower) @Matches(/^#[0-9a-f]{6}$/) colorHex?: string;
  @IsOptional()
  @Transform(lower)
  @Matches(/^#[0-9a-f]{6}$/)
  secondaryColorHex?: string | null;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @Matches(/^#[0-9a-f]{6}$/, { each: true })
  palette?: string[];
  @IsOptional() @IsIn(PATTERNS) pattern?: string;
  @IsOptional() @IsArray() @IsIn(STYLES, { each: true }) styles?: string[];
  @IsOptional() @IsArray() @IsIn(SEASONS, { each: true }) seasons?: string[];
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(5) warmth?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) formality?: number;
  @IsOptional() @IsBoolean() waterproof?: boolean;
  @IsOptional() @IsString() @MaxLength(80) brand?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
  @IsOptional() @IsString() @MaxLength(200) imageUrl?: string | null;
  @IsOptional() @IsBoolean() favorite?: boolean;
  @IsOptional() @IsBoolean() useCutout?: boolean;
}

export class ListGarmentsQuery {
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() slot?: string;
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsIn(STYLES) style?: string;
  @IsOptional() @IsIn(SEASONS) season?: string;
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  favorite?: boolean;
}
