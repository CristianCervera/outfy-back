import type { Trend } from './trend.entity.js';

/** Initial trends, loaded once into an empty table. Admins can edit them afterwards. */
export const DEFAULT_TRENDS: Partial<Trend>[] = [
  {
    name: 'Burdeos y tonos vino',
    nameEn: 'Burgundy and wine tones',
    descriptionEn:
      'Burgundy is still the star colour of autumn-winter: in sweaters, coats and bags.',
    description:
      'El burdeos sigue siendo el color estrella del otoño-invierno: en jerséis, abrigos y bolsos.',
    season: 'autumn',
    colors: ['#6d1a2a', '#7b2234'],
    styles: ['elegant', 'casual'],
    categories: ['sweater', 'coat', 'bag'],
  },
  {
    name: 'Marrón chocolate',
    nameEn: 'Chocolate brown',
    descriptionEn:
      'Brown replaces black as the go-to neutral: pair it with ecru, sky blue or pink.',
    description:
      'El marrón sustituye al negro como neutro: combínalo con crudo, azul celeste o rosa.',
    season: 'winter',
    colors: ['#3f2a1d', '#6b4423'],
    styles: ['elegant', 'minimalist', 'business'],
    categories: ['coat', 'leather-jacket', 'boots', 'trousers'],
  },
  {
    name: 'Quiet luxury',
    nameEn: 'Quiet luxury',
    descriptionEn:
      'Quality basics in neutral tones (camel, grey, ecru) and clean silhouettes.',
    description:
      'Básicos de calidad en tonos neutros (camel, gris, crudo) y siluetas limpias.',
    season: 'all',
    colors: ['#b98a4f', '#efe6d2', '#8c8c8c'],
    styles: ['minimalist', 'elegant', 'business'],
    categories: ['coat', 'sweater', 'trousers', 'loafers'],
  },
  {
    name: 'Verde oliva y militar',
    nameEn: 'Olive and military green',
    descriptionEn:
      'Muted greens work almost like a neutral in jackets and trousers.',
    description:
      'Los verdes apagados funcionan casi como un neutro en chaquetas y pantalones.',
    season: 'autumn',
    colors: ['#5b6236', '#3f4a2f'],
    styles: ['streetwear', 'casual'],
    categories: ['jacket', 'chinos', 'raincoat'],
  },
  {
    name: 'Pastel mantequilla',
    nameEn: 'Butter pastels',
    descriptionEn: 'Butter yellow, mint green and dusty pink for spring.',
    description:
      'Amarillo mantequilla, verde menta y rosa palo para la primavera.',
    season: 'spring',
    colors: ['#f3e3a0', '#a8e0c2', '#e9c2c0'],
    styles: ['casual', 'boho'],
    categories: ['blouse', 'cardigan', 'dress', 'skirt'],
  },
  {
    name: 'Total white y lino',
    nameEn: 'All white and linen',
    descriptionEn:
      'White and ecru head to toe, with cool fabrics for the heat.',
    description:
      'Blanco y crudo de pies a cabeza, con tejidos frescos para el calor.',
    season: 'summer',
    colors: ['#f7f7f5', '#efe6d2'],
    styles: ['boho', 'minimalist', 'casual'],
    categories: ['shirt', 'trousers', 'dress', 'sandals'],
  },
  {
    name: 'Denim total',
    nameEn: 'Double denim',
    descriptionEn:
      'Denim on denim, in similar tones or playing with different washes.',
    description:
      'Vaquero con vaquero, en tonos parecidos o jugando con lavados distintos.',
    season: 'all',
    colors: ['#4a6b8f'],
    styles: ['casual', 'streetwear'],
    categories: ['jeans', 'denim-jacket'],
  },
];
