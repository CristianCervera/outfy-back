export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export const STYLES = [
  'casual',
  'elegant',
  'formal',
  'business',
  'sporty',
  'streetwear',
  'party',
  'boho',
  'minimalist',
] as const;
export type Style = (typeof STYLES)[number];

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

export const PATTERNS = [
  'solid',
  'striped',
  'checked',
  'dotted',
  'floral',
  'printed',
  'denim',
] as const;
export type Pattern = (typeof PATTERNS)[number];
