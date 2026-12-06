import { i18nValidationMessage } from '@nestjs/i18n';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { STYLES } from '../common/enums.js';

export class CreateOutfitDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  name: string;

  @IsArray()
  @ArrayMinSize(1, {
    message: i18nValidationMessage('errors.outfitNeedsGarment'),
  })
  @ArrayMaxSize(12)
  @IsUUID('all', { each: true })
  garmentIds: string[];

  @IsOptional() @IsIn(STYLES) style?: string | null;
  @IsOptional() @IsString() @MaxLength(120) occasion?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
  @IsOptional() @IsIn(['manual', 'generated', 'today']) source?:
    'manual' | 'generated' | 'today';
  @IsOptional() @IsObject() context?: Record<string, unknown> | null;
  @IsOptional() @IsBoolean() favorite?: boolean;
  /** Mark as worn right away (used by "¿Qué me pongo hoy?"). */
  @IsOptional() @IsBoolean() wearNow?: boolean;
}

export class UpdateOutfitDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(120) name?: string;
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsUUID('all', { each: true })
  garmentIds?: string[];
  @IsOptional() @IsIn(STYLES) style?: string | null;
  @IsOptional() @IsString() @MaxLength(120) occasion?: string | null;
  @IsOptional() @IsString() @MaxLength(500) notes?: string | null;
  @IsOptional() @IsBoolean() favorite?: boolean;
}

export class GenerateOutfitsDto {
  @IsOptional() @IsIn(STYLES) style?: string;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(8) count = 4;

  /** Manual temperature (°C); otherwise uses the weather when lat/lon are known. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-40)
  @Max(55)
  temperature?: number;
  @IsOptional() @IsBoolean() rainy?: boolean;
  @IsOptional() @IsBoolean() useWeather?: boolean;
  /** Complete (or replace an empty wardrobe) with suggested garments from the catalogue. Default true. */
  @IsOptional() @IsBoolean() useInspiration?: boolean;
  @IsOptional() @IsLatitude() latitude?: number;
  @IsOptional() @IsLongitude() longitude?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @IsUUID('all', { each: true })
  includeIds?: string[];
  @IsOptional() @IsArray() @IsUUID('all', { each: true }) excludeIds?: string[];
}

export class EvaluateOutfitDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsUUID('all', { each: true })
  garmentIds: string[];
  @IsOptional() @IsIn(STYLES) style?: string;
  @IsOptional() @Type(() => Number) @IsNumber() temperature?: number;
}
