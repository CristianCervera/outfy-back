import { i18nValidationMessage } from '@nestjs/i18n';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEmail,
  IsIn,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { STYLES } from '../common/enums.js';

const normalizeEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class LoginDto {
  @Transform(normalizeEmail)
  @IsEmail({}, { message: i18nValidationMessage('errors.invalidEmail') })
  email: string;

  @IsString()
  @MaxLength(200)
  password: string;
}

export class RegisterDto extends LoginDto {
  @IsString()
  @MinLength(2, { message: i18nValidationMessage('errors.nameTooShort') })
  @MaxLength(120)
  name: string;

  @IsString()
  @MinLength(8, { message: i18nValidationMessage('errors.passwordTooShort') })
  @MaxLength(200)
  declare password: string;

  /** Which model shows the outfits (and which clothes to suggest). */
  @IsOptional()
  @IsIn(['women', 'men', 'any'])
  fashionPreference?: 'women' | 'men' | 'any';
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string | null;

  @IsOptional()
  @IsLatitude()
  latitude?: number | null;

  @IsOptional()
  @IsLongitude()
  longitude?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(STYLES.length)
  @IsIn(STYLES, { each: true })
  preferredStyles?: string[];

  @IsOptional()
  @IsIn(['women', 'men', 'any'])
  fashionPreference?: 'women' | 'men' | 'any';
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: i18nValidationMessage('errors.passwordTooShort') })
  @MaxLength(200)
  newPassword: string;
}
