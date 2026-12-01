import { en } from './en.js';
import { es, type Translations } from './es.js';

export const CATALOGS = { es, en };
export const SUPPORTED_LOCALES = ['es', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

declare module '@nestjs/i18n' {
  interface I18nTypes {
    translations: Translations;
  }
}
