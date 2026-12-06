import { category, defaultSeasons } from '../garments/catalog.js';

/**
 * Garments Outfy can suggest when the user's wardrobe is empty or missing a
 * kind of garment (no shoes, no coat…). Generic pieces with no brand: the
 * app shows them as illustrations and links to searches in online shops.
 */
export type Audience = 'women' | 'men' | 'unisex';

interface Entry {
  id: string;
  es: string;
  en: string;
  category: string;
  colorHex: string;
  secondaryColorHex?: string;
  pattern?: string;
  audience: Audience;
  styles?: string[];
}

const ENTRIES: Entry[] = [
  // Tops
  {
    id: 'white-tee',
    es: 'Camiseta blanca básica',
    en: 'Basic white T-shirt',
    category: 'tshirt',
    colorHex: '#f7f7f5',
    audience: 'unisex',
  },
  {
    id: 'black-tee',
    es: 'Camiseta negra básica',
    en: 'Basic black T-shirt',
    category: 'tshirt',
    colorHex: '#151515',
    audience: 'unisex',
  },
  {
    id: 'breton-tee',
    es: 'Camiseta de rayas marinera',
    en: 'Breton striped T-shirt',
    category: 'tshirt',
    colorHex: '#f4f1ea',
    secondaryColorHex: '#1b2a4a',
    pattern: 'striped',
    audience: 'unisex',
  },
  {
    id: 'oxford-shirt',
    es: 'Camisa Oxford azul claro',
    en: 'Light blue Oxford shirt',
    category: 'shirt',
    colorHex: '#9cc3e6',
    audience: 'unisex',
  },
  {
    id: 'white-shirt',
    es: 'Camisa blanca de popelín',
    en: 'White poplin shirt',
    category: 'shirt',
    colorHex: '#f8f8f6',
    audience: 'unisex',
  },
  {
    id: 'linen-shirt',
    es: 'Camisa de lino crudo',
    en: 'Ecru linen shirt',
    category: 'shirt',
    colorHex: '#efe6d2',
    audience: 'unisex',
    styles: ['casual', 'boho', 'minimalist'],
  },
  {
    id: 'satin-blouse',
    es: 'Blusa satinada champán',
    en: 'Champagne satin blouse',
    category: 'blouse',
    colorHex: '#e6d3b3',
    audience: 'women',
  },
  {
    id: 'floral-blouse',
    es: 'Blusa de flores',
    en: 'Floral blouse',
    category: 'blouse',
    colorHex: '#f3e1dd',
    secondaryColorHex: '#b5543c',
    pattern: 'floral',
    audience: 'women',
  },
  {
    id: 'navy-polo',
    es: 'Polo azul marino',
    en: 'Navy polo shirt',
    category: 'polo',
    colorHex: '#1b2a4a',
    audience: 'men',
  },
  {
    id: 'black-tank',
    es: 'Top de tirantes negro',
    en: 'Black tank top',
    category: 'tank-top',
    colorHex: '#141414',
    audience: 'women',
  },
  // Knitwear and sweatshirts
  {
    id: 'burgundy-sweater',
    es: 'Jersey de punto burdeos',
    en: 'Burgundy knit sweater',
    category: 'sweater',
    colorHex: '#6d1a2a',
    audience: 'unisex',
  },
  {
    id: 'camel-sweater',
    es: 'Jersey de cuello redondo camel',
    en: 'Camel crew-neck sweater',
    category: 'sweater',
    colorHex: '#b98a4f',
    audience: 'unisex',
  },
  {
    id: 'grey-sweater',
    es: 'Jersey gris jaspeado',
    en: 'Grey marl sweater',
    category: 'sweater',
    colorHex: '#9a9a9a',
    audience: 'unisex',
  },
  {
    id: 'butter-cardigan',
    es: 'Cárdigan amarillo mantequilla',
    en: 'Butter yellow cardigan',
    category: 'cardigan',
    colorHex: '#f3e3a0',
    audience: 'women',
  },
  {
    id: 'ecru-cardigan',
    es: 'Cárdigan de punto crudo',
    en: 'Ecru knit cardigan',
    category: 'cardigan',
    colorHex: '#efe6d2',
    audience: 'unisex',
  },
  {
    id: 'grey-hoodie',
    es: 'Sudadera con capucha gris',
    en: 'Grey hoodie',
    category: 'hoodie',
    colorHex: '#8c8c8c',
    audience: 'unisex',
  },
  {
    id: 'olive-hoodie',
    es: 'Sudadera verde oliva',
    en: 'Olive green sweatshirt',
    category: 'hoodie',
    colorHex: '#5b6236',
    audience: 'unisex',
  },
  // Jackets and coats
  {
    id: 'camel-coat',
    es: 'Abrigo largo camel',
    en: 'Long camel coat',
    category: 'coat',
    colorHex: '#b98a4f',
    audience: 'unisex',
  },
  {
    id: 'black-coat',
    es: 'Abrigo de paño negro',
    en: 'Black wool coat',
    category: 'coat',
    colorHex: '#1a1a1a',
    audience: 'unisex',
  },
  {
    id: 'trench',
    es: 'Gabardina beige',
    en: 'Beige trench coat',
    category: 'raincoat',
    colorHex: '#d8c3a0',
    audience: 'unisex',
  },
  {
    id: 'denim-jacket',
    es: 'Cazadora vaquera',
    en: 'Denim jacket',
    category: 'denim-jacket',
    colorHex: '#5d7ea3',
    pattern: 'denim',
    audience: 'unisex',
  },
  {
    id: 'leather-jacket',
    es: 'Cazadora de piel negra',
    en: 'Black leather jacket',
    category: 'leather-jacket',
    colorHex: '#171717',
    audience: 'unisex',
  },
  {
    id: 'chocolate-jacket',
    es: 'Chaqueta de ante chocolate',
    en: 'Chocolate suede jacket',
    category: 'jacket',
    colorHex: '#3f2a1d',
    audience: 'unisex',
  },
  {
    id: 'navy-blazer',
    es: 'Blazer azul marino',
    en: 'Navy blazer',
    category: 'blazer',
    colorHex: '#1b2a4a',
    audience: 'unisex',
  },
  {
    id: 'grey-blazer',
    es: 'Americana gris',
    en: 'Grey blazer',
    category: 'blazer',
    colorHex: '#6f7378',
    audience: 'unisex',
  },
  {
    id: 'black-puffer',
    es: 'Plumífero negro',
    en: 'Black puffer jacket',
    category: 'puffer',
    colorHex: '#161616',
    audience: 'unisex',
  },
  {
    id: 'olive-parka',
    es: 'Chaqueta verde militar',
    en: 'Military green jacket',
    category: 'jacket',
    colorHex: '#3f4a2f',
    audience: 'unisex',
  },
  // Bottoms
  {
    id: 'straight-jeans',
    es: 'Vaqueros rectos azules',
    en: 'Straight blue jeans',
    category: 'jeans',
    colorHex: '#4a6b8f',
    pattern: 'denim',
    audience: 'unisex',
  },
  {
    id: 'black-jeans',
    es: 'Vaqueros negros',
    en: 'Black jeans',
    category: 'jeans',
    colorHex: '#1f1f22',
    pattern: 'denim',
    audience: 'unisex',
  },
  {
    id: 'black-trousers',
    es: 'Pantalón de pinzas negro',
    en: 'Black pleated trousers',
    category: 'trousers',
    colorHex: '#1d1d1f',
    audience: 'unisex',
  },
  {
    id: 'grey-trousers',
    es: 'Pantalón de traje gris',
    en: 'Grey suit trousers',
    category: 'trousers',
    colorHex: '#6f7378',
    audience: 'men',
  },
  {
    id: 'beige-chinos',
    es: 'Chinos beige',
    en: 'Beige chinos',
    category: 'chinos',
    colorHex: '#d8c3a0',
    audience: 'unisex',
  },
  {
    id: 'navy-chinos',
    es: 'Chinos azul marino',
    en: 'Navy chinos',
    category: 'chinos',
    colorHex: '#22304f',
    audience: 'men',
  },
  {
    id: 'grey-joggers',
    es: 'Pantalón de chándal gris',
    en: 'Grey joggers',
    category: 'joggers',
    colorHex: '#8c8c8c',
    audience: 'unisex',
  },
  {
    id: 'linen-trousers',
    es: 'Pantalón de lino blanco',
    en: 'White linen trousers',
    category: 'trousers',
    colorHex: '#f4f1ea',
    audience: 'unisex',
    styles: ['boho', 'minimalist', 'casual', 'elegant'],
  },
  {
    id: 'denim-shorts',
    es: 'Pantalón corto vaquero',
    en: 'Denim shorts',
    category: 'shorts',
    colorHex: '#6f90b6',
    pattern: 'denim',
    audience: 'unisex',
  },
  {
    id: 'satin-skirt',
    es: 'Falda midi satinada',
    en: 'Satin midi skirt',
    category: 'skirt',
    colorHex: '#c9b28a',
    audience: 'women',
  },
  {
    id: 'black-skirt',
    es: 'Falda negra plisada',
    en: 'Black pleated skirt',
    category: 'skirt',
    colorHex: '#171717',
    audience: 'women',
  },
  {
    id: 'black-leggings',
    es: 'Mallas negras',
    en: 'Black leggings',
    category: 'leggings',
    colorHex: '#141414',
    audience: 'women',
  },
  // One-pieces
  {
    id: 'black-dress',
    es: 'Vestido negro midi',
    en: 'Black midi dress',
    category: 'dress',
    colorHex: '#151515',
    audience: 'women',
    styles: ['elegant', 'party', 'minimalist'],
  },
  {
    id: 'floral-dress',
    es: 'Vestido de flores',
    en: 'Floral dress',
    category: 'dress',
    colorHex: '#e9c2c0',
    secondaryColorHex: '#ffffff',
    pattern: 'floral',
    audience: 'women',
  },
  {
    id: 'burgundy-dress',
    es: 'Vestido burdeos',
    en: 'Burgundy dress',
    category: 'dress',
    colorHex: '#6d1a2a',
    audience: 'women',
    styles: ['elegant', 'party'],
  },
  {
    id: 'denim-jumpsuit',
    es: 'Mono vaquero',
    en: 'Denim jumpsuit',
    category: 'jumpsuit',
    colorHex: '#5d7ea3',
    pattern: 'denim',
    audience: 'women',
  },
  {
    id: 'navy-suit',
    es: 'Traje azul marino',
    en: 'Navy suit',
    category: 'suit',
    colorHex: '#1b2a4a',
    audience: 'men',
  },
  // Shoes
  {
    id: 'white-sneakers',
    es: 'Zapatillas blancas de piel',
    en: 'White leather sneakers',
    category: 'sneakers',
    colorHex: '#f6f5f2',
    audience: 'unisex',
  },
  {
    id: 'black-sneakers',
    es: 'Zapatillas negras',
    en: 'Black sneakers',
    category: 'sneakers',
    colorHex: '#1a1a1a',
    audience: 'unisex',
  },
  {
    id: 'chelsea-boots',
    es: 'Botines chelsea marrones',
    en: 'Brown Chelsea boots',
    category: 'boots',
    colorHex: '#4a3022',
    audience: 'unisex',
  },
  {
    id: 'black-boots',
    es: 'Botines negros',
    en: 'Black ankle boots',
    category: 'boots',
    colorHex: '#151515',
    audience: 'unisex',
  },
  {
    id: 'loafers',
    es: 'Mocasines de piel negros',
    en: 'Black leather loafers',
    category: 'loafers',
    colorHex: '#161616',
    audience: 'unisex',
  },
  {
    id: 'derby-shoes',
    es: 'Zapatos de cordones marrones',
    en: 'Brown lace-up shoes',
    category: 'shoes',
    colorHex: '#5a3a24',
    audience: 'men',
  },
  {
    id: 'heels',
    es: 'Zapatos de tacón negros',
    en: 'Black heels',
    category: 'heels',
    colorHex: '#141414',
    audience: 'women',
  },
  {
    id: 'sandals',
    es: 'Sandalias de piel',
    en: 'Leather sandals',
    category: 'sandals',
    colorHex: '#b98a4f',
    audience: 'unisex',
  },
  // Accessories
  {
    id: 'leather-bag',
    es: 'Bolso de piel marrón',
    en: 'Brown leather bag',
    category: 'bag',
    colorHex: '#6b4423',
    audience: 'women',
  },
  {
    id: 'black-bag',
    es: 'Bolso negro',
    en: 'Black handbag',
    category: 'bag',
    colorHex: '#171717',
    audience: 'women',
  },
  {
    id: 'backpack',
    es: 'Mochila negra',
    en: 'Black backpack',
    category: 'bag',
    colorHex: '#1c1c1c',
    audience: 'men',
  },
  {
    id: 'wool-scarf',
    es: 'Bufanda de lana gris',
    en: 'Grey wool scarf',
    category: 'scarf',
    colorHex: '#8c8c8c',
    audience: 'unisex',
  },
  {
    id: 'camel-scarf',
    es: 'Bufanda camel',
    en: 'Camel scarf',
    category: 'scarf',
    colorHex: '#b98a4f',
    audience: 'unisex',
  },
  {
    id: 'beanie',
    es: 'Gorro de lana negro',
    en: 'Black beanie',
    category: 'beanie',
    colorHex: '#1a1a1a',
    audience: 'unisex',
  },
  {
    id: 'cap',
    es: 'Gorra beige',
    en: 'Beige cap',
    category: 'cap',
    colorHex: '#d8c3a0',
    audience: 'unisex',
  },
  {
    id: 'belt',
    es: 'Cinturón de piel',
    en: 'Leather belt',
    category: 'belt',
    colorHex: '#3f2a1d',
    audience: 'unisex',
  },
  {
    id: 'tie',
    es: 'Corbata azul marino',
    en: 'Navy tie',
    category: 'tie',
    colorHex: '#1b2a4a',
    audience: 'men',
  },
];

/** A catalogue garment, shaped like a wardrobe garment so the engine and the app can use it. */
export interface InspirationGarment {
  id: string;
  inspiration: true;
  name: string;
  category: string;
  colorHex: string;
  secondaryColorHex: string | null;
  palette: string[];
  pattern: string;
  styles: string[];
  seasons: string[];
  warmth: number;
  formality: number;
  waterproof: boolean;
  favorite: false;
  brand: null;
  notes: null;
  imageUrl: null;
  thumbUrl: null;
  cutoutUrl: null;
  cutoutThumbUrl: null;
  timesWorn: 0;
  lastWornAt: null;
  /** What to search for in online shops (localized, with the audience). */
  shopQuery: string;
}

export const INSPIRATION_PREFIX = 'inspo-';

const AUDIENCE_WORDS: Record<'es' | 'en', Record<'women' | 'men', string>> = {
  es: { women: 'mujer', men: 'hombre' },
  en: { women: "women's", men: "men's" },
};

/**
 * Catalogue garments for a user's preference, in their language.
 * `women`/`men` include unisex pieces; `any` returns everything.
 */
export function inspirationGarments(
  preference: 'women' | 'men' | 'any' | null,
  lang: 'es' | 'en',
): InspirationGarment[] {
  return ENTRIES.filter(
    (e) =>
      !preference ||
      preference === 'any' ||
      e.audience === 'unisex' ||
      e.audience === preference,
  ).map((e) => {
    const info = category(e.category);
    const name = lang === 'en' ? e.en : e.es;
    const who =
      preference === 'women' || preference === 'men'
        ? AUDIENCE_WORDS[lang][preference]
        : null;
    const query =
      lang === 'en'
        ? [who, name].filter(Boolean).join(' ')
        : [name, who].filter(Boolean).join(' ');
    return {
      id: INSPIRATION_PREFIX + e.id,
      inspiration: true,
      name,
      category: e.category,
      colorHex: e.colorHex,
      secondaryColorHex: e.secondaryColorHex ?? null,
      palette: [
        e.colorHex,
        ...(e.secondaryColorHex ? [e.secondaryColorHex] : []),
      ],
      pattern: e.pattern ?? 'solid',
      styles: e.styles ?? info.styles,
      seasons: defaultSeasons(info.warmth),
      warmth: info.warmth,
      formality: info.formality,
      waterproof: !!info.waterproof,
      favorite: false,
      brand: null,
      notes: null,
      imageUrl: null,
      thumbUrl: null,
      cutoutUrl: null,
      cutoutThumbUrl: null,
      timesWorn: 0,
      lastWornAt: null,
      shopQuery: query.toLowerCase(),
    };
  });
}

export function inspirationById(
  id: string,
  preference: 'women' | 'men' | 'any' | null,
  lang: 'es' | 'en',
) {
  return inspirationGarments(preference, lang).find((g) => g.id === id) ?? null;
}
