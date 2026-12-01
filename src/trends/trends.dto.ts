import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { SEASONS, STYLES } from '../common/enums.js';
import { CATEGORY_CODES } from '../garments/catalog.js';

export class TrendDto {
  @IsString() @MinLength(2) @MaxLength(80) name: string;
  @IsOptional() @IsString() @MaxLength(400) description?: string | null;
  @IsOptional() @IsString() @MaxLength(80) nameEn?: string | null;
  @IsOptional() @IsString() @MaxLength(400) descriptionEn?: string | null;
  @IsIn([...SEASONS, 'all']) season: string;
  @IsArray()
  @ArrayMaxSize(8)
  @Matches(/^#[0-9a-fA-F]{6}$/, { each: true })
  colors: string[];
  @IsArray() @IsIn(STYLES, { each: true }) styles: string[];
  @IsArray() @IsIn(CATEGORY_CODES, { each: true }) categories: string[];
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateTrendDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(400) description?: string | null;
  @IsOptional() @IsString() @MaxLength(80) nameEn?: string | null;
  @IsOptional() @IsString() @MaxLength(400) descriptionEn?: string | null;
  @IsOptional() @IsIn([...SEASONS, 'all']) season?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @Matches(/^#[0-9a-fA-F]{6}$/, { each: true })
  colors?: string[];
  @IsOptional() @IsArray() @IsIn(STYLES, { each: true }) styles?: string[];
  @IsOptional()
  @IsArray()
  @IsIn(CATEGORY_CODES, { each: true })
  categories?: string[];
  @IsOptional() @IsBoolean() active?: boolean;
}
