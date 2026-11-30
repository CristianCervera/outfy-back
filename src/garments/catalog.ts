import type { Season, Style } from '../common/enums.js';

/**
 * Where a garment goes in an outfit.
 * - top: base layer worn against the body (t-shirt, shirt...)
 * - mid: optional warm layer over the top (sweater, hoodie...)
 * - outer: jacket or coat
 * - bottom: trousers, skirts...
 * - onepiece: replaces top + bottom (dress, jumpsuit)
 */
export type Slot =
  'top' | 'mid' | 'outer' | 'bottom' | 'onepiece' | 'shoes' | 'accessory';

export interface CategoryInfo {
  code: string;
  label: string;
  slot: Slot;
  warmth: number; // 0 (very light) .. 5 (very warm)
  formality: number; // 1 (sport) .. 5 (formal)
  styles: Style[];
  waterproof?: boolean;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    code: 'tshirt',
    label: 'Camiseta',
    slot: 'top',
    warmth: 1,
    formality: 1,
    styles: ['casual', 'sporty', 'streetwear', 'minimalist'],
  },
  {
    code: 'tank-top',
    label: 'Top / tirantes',
    slot: 'top',
    warmth: 0,
    formality: 2,
    styles: ['casual', 'party', 'sporty', 'boho'],
  },
  {
    code: 'shirt',
    label: 'Camisa',
    slot: 'top',
    warmth: 1,
    formality: 4,
    styles: ['business', 'formal', 'elegant', 'casual', 'minimalist'],
  },
  {
    code: 'blouse',
    label: 'Blusa',
    slot: 'top',
    warmth: 1,
    formality: 3,
    styles: ['elegant', 'business', 'casual', 'boho'],
  },
  {
    code: 'polo',
    label: 'Polo',
    slot: 'top',
    warmth: 1,
    formality: 2,
    styles: ['casual', 'sporty', 'business'],
  },
  {
    code: 'sweater',
    label: 'Jersey',
    slot: 'mid',
    warmth: 3,
    formality: 3,
    styles: ['casual', 'business', 'elegant', 'minimalist'],
  },
  {
    code: 'hoodie',
    label: 'Sudadera',
    slot: 'mid',
    warmth: 3,
    formality: 1,
    styles: ['casual', 'sporty', 'streetwear'],
  },
  {
    code: 'cardigan',
    label: 'Cárdigan',
    slot: 'mid',
    warmth: 2,
    formality: 3,
    styles: ['casual', 'boho', 'elegant', 'business'],
  },
  {
    code: 'jacket',
    label: 'Chaqueta',
    slot: 'outer',
    warmth: 3,
    formality: 2,
    styles: ['casual', 'streetwear', 'minimalist'],
  },
  {
    code: 'denim-jacket',
    label: 'Cazadora vaquera',
    slot: 'outer',
    warmth: 2,
    formality: 1,
    styles: ['casual', 'streetwear', 'boho'],
  },
  {
    code: 'leather-jacket',
    label: 'Cazadora de cuero',
    slot: 'outer',
    warmth: 3,
    formality: 2,
    styles: ['streetwear', 'party', 'casual'],
  },
  {
    code: 'blazer',
    label: 'Americana / blazer',
    slot: 'outer',
    warmth: 2,
    formality: 4,
    styles: ['business', 'formal', 'elegant', 'minimalist'],
  },
  {
    code: 'coat',
    label: 'Abrigo',
    slot: 'outer',
    warmth: 5,
    formality: 4,
    styles: ['elegant', 'business', 'formal', 'minimalist'],
  },
  {
    code: 'puffer',
    label: 'Plumífero',
    slot: 'outer',
    warmth: 5,
    formality: 1,
    styles: ['casual', 'streetwear', 'sporty'],
  },
  {
    code: 'raincoat',
    label: 'Chubasquero / gabardina',
    slot: 'outer',
    warmth: 2,
    formality: 3,
    styles: ['casual', 'business', 'minimalist'],
    waterproof: true,
  },
  {
    code: 'jeans',
    label: 'Vaqueros',
    slot: 'bottom',
    warmth: 2,
    formality: 2,
    styles: ['casual', 'streetwear', 'boho', 'minimalist'],
  },
  {
    code: 'trousers',
    label: 'Pantalón de vestir',
    slot: 'bottom',
    warmth: 2,
    formality: 4,
    styles: ['business', 'formal', 'elegant', 'minimalist'],
  },
  {
    code: 'chinos',
    label: 'Chinos',
    slot: 'bottom',
    warmth: 2,
    formality: 3,
    styles: ['casual', 'business', 'minimalist'],
  },
  {
    code: 'joggers',
    label: 'Pantalón de chándal',
    slot: 'bottom',
    warmth: 2,
    formality: 1,
    styles: ['sporty', 'streetwear', 'casual'],
  },
  {
    code: 'shorts',
    label: 'Pantalón corto',
    slot: 'bottom',
    warmth: 0,
    formality: 1,
    styles: ['casual', 'sporty', 'boho'],
  },
  {
    code: 'skirt',
    label: 'Falda',
    slot: 'bottom',
    warmth: 1,
    formality: 3,
    styles: ['elegant', 'casual', 'boho', 'party'],
  },
  {
    code: 'leggings',
    label: 'Mallas / leggings',
    slot: 'bottom',
    warmth: 1,
    formality: 1,
    styles: ['sporty', 'casual'],
  },
  {
    code: 'dress',
    label: 'Vestido',
    slot: 'onepiece',
    warmth: 1,
    formality: 3,
    styles: ['elegant', 'party', 'casual', 'boho'],
  },
  {
    code: 'jumpsuit',
    label: 'Mono',
    slot: 'onepiece',
    warmth: 2,
    formality: 3,
    styles: ['elegant', 'casual', 'party', 'minimalist'],
  },
  {
    code: 'suit',
    label: 'Traje',
    slot: 'onepiece',
    warmth: 3,
    formality: 5,
    styles: ['formal', 'business', 'elegant'],
  },
  {
    code: 'sneakers',
    label: 'Zapatillas',
    slot: 'shoes',
    warmth: 1,
    formality: 1,
    styles: ['casual', 'sporty', 'streetwear', 'minimalist'],
  },
  {
    code: 'shoes',
    label: 'Zapatos',
    slot: 'shoes',
    warmth: 1,
    formality: 5,
    styles: ['formal', 'business', 'elegant'],
  },
  {
    code: 'loafers',
    label: 'Mocasines',
    slot: 'shoes',
    warmth: 1,
    formality: 4,
    styles: ['business', 'elegant', 'casual', 'minimalist'],
  },
  {
    code: 'boots',
    label: 'Botas / botines',
    slot: 'shoes',
    warmth: 3,
    formality: 3,
    styles: ['casual', 'streetwear', 'elegant', 'boho'],
    waterproof: true,
  },
  {
    code: 'heels',
    label: 'Tacones',
    slot: 'shoes',
    warmth: 0,
    formality: 5,
    styles: ['party', 'elegant', 'formal'],
  },
  {
    code: 'sandals',
    label: 'Sandalias',
    slot: 'shoes',
    warmth: 0,
    formality: 2,
    styles: ['casual', 'boho', 'party'],
  },
  {
    code: 'cap',
    label: 'Gorra / sombrero',
    slot: 'accessory',
    warmth: 0,
    formality: 1,
    styles: ['casual', 'sporty', 'streetwear', 'boho'],
  },
  {
    code: 'beanie',
    label: 'Gorro de lana',
    slot: 'accessory',
    warmth: 2,
    formality: 1,
    styles: ['casual', 'streetwear'],
  },
  {
    code: 'scarf',
    label: 'Bufanda / pañuelo',
    slot: 'accessory',
    warmth: 2,
    formality: 3,
    styles: ['casual', 'elegant', 'boho', 'business'],
  },
  {
    code: 'bag',
    label: 'Bolso / mochila',
    slot: 'accessory',
    warmth: 0,
    formality: 3,
    styles: ['casual', 'elegant', 'business', 'party', 'boho', 'minimalist'],
  },
  {
    code: 'belt',
    label: 'Cinturón',
    slot: 'accessory',
    warmth: 0,
    formality: 4,
    styles: ['business', 'formal', 'elegant', 'casual'],
  },
  {
    code: 'tie',
    label: 'Corbata / pajarita',
    slot: 'accessory',
    warmth: 0,
    formality: 5,
    styles: ['formal', 'business'],
  },
];

const BY_CODE = new Map(CATEGORIES.map((c) => [c.code, c]));
export const CATEGORY_CODES = CATEGORIES.map((c) => c.code);

export function category(code: string): CategoryInfo {
  return BY_CODE.get(code) ?? CATEGORIES[0];
}

export function defaultSeasons(warmth: number): Season[] {
  if (warmth <= 0) return ['spring', 'summer'];
  if (warmth === 1) return ['spring', 'summer', 'autumn'];
  if (warmth === 2) return ['spring', 'summer', 'autumn', 'winter'];
  if (warmth === 3) return ['spring', 'autumn', 'winter'];
  return ['autumn', 'winter'];
}
