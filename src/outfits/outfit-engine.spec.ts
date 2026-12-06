import { category } from '../garments/catalog.js';
import {
  EngineGarment,
  generateOutfits,
  scoreOutfit,
  seededRandom,
} from './outfit-engine.js';

let n = 0;
function g(
  categoryCode: string,
  colorHex: string,
  extra: Partial<EngineGarment> = {},
): EngineGarment {
  const info = category(categoryCode);
  return {
    id: `g${++n}`,
    name: `${info.label} ${colorHex}`,
    category: categoryCode,
    colorHex,
    pattern: 'solid',
    styles: info.styles,
    seasons: ['spring', 'summer', 'autumn', 'winter'],
    warmth: info.warmth,
    formality: info.formality,
    waterproof: !!info.waterproof,
    ...extra,
  };
}

const wardrobe = [
  g('tshirt', '#ffffff'),
  g('tshirt', '#111111'),
  g('shirt', '#9cc3e6'),
  g('sweater', '#6d1a2a'),
  g('hoodie', '#8c8c8c'),
  g('coat', '#b98a4f'),
  g('puffer', '#111111'),
  g('raincoat', '#3f4a2f'),
  g('jeans', '#4a6b8f'),
  g('trousers', '#1b2a4a'),
  g('shorts', '#d8c3a0'),
  g('dress', '#e9c2c0'),
  g('sneakers', '#ffffff'),
  g('shoes', '#3f2a1d'),
  g('sandals', '#b98a4f'),
  g('boots', '#111111'),
  g('scarf', '#c8c8c8'),
  g('bag', '#111111'),
];

const slotOf = (x: EngineGarment) => category(x.category).slot;

describe('outfit engine', () => {
  it('always returns complete outfits', () => {
    const results = generateOutfits(
      wardrobe,
      { season: 'spring', random: seededRandom(1) },
      3,
    );
    expect(results).toHaveLength(3);
    for (const r of results) {
      const slots = r.garments.map(slotOf);
      const hasBody =
        slots.includes('onepiece') ||
        (slots.includes('top') && slots.includes('bottom'));
      expect(hasBody).toBe(true);
      expect(slots).toContain('shoes');
    }
  });

  it('dresses warmly when it is freezing', () => {
    const [best] = generateOutfits(
      wardrobe,
      { season: 'winter', temperature: 0, random: seededRandom(2) },
      1,
    );
    const cats = best.garments.map((x) => x.category);
    expect(cats.some((c) => c === 'coat' || c === 'puffer')).toBe(true);
    expect(cats).not.toContain('shorts');
    expect(cats).not.toContain('sandals');
  });

  it('keeps it light in the heat', () => {
    const [best] = generateOutfits(
      wardrobe,
      { season: 'summer', temperature: 31, random: seededRandom(3) },
      1,
    );
    const slots = best.garments.map(slotOf);
    expect(slots).not.toContain('outer');
    expect(slots).not.toContain('mid');
  });

  it('respects the requested style', () => {
    const [best] = generateOutfits(
      wardrobe,
      {
        season: 'autumn',
        temperature: 16,
        style: 'formal',
        random: seededRandom(4),
      },
      1,
    );
    const cats = best.garments.map((x) => x.category);
    expect(cats).toContain('trousers');
    expect(cats).toContain('shoes');
  });

  it('prefers waterproof garments when it rains', () => {
    const [best] = generateOutfits(
      wardrobe,
      {
        season: 'autumn',
        temperature: 12,
        rainy: true,
        random: seededRandom(5),
      },
      1,
    );
    expect(best.garments.some((x) => x.waterproof)).toBe(true);
  });

  it('includes garments the user asked for', () => {
    const shirt = wardrobe.find((x) => x.category === 'shirt')!;
    const results = generateOutfits(
      wardrobe,
      { season: 'spring', includeIds: [shirt.id], random: seededRandom(6) },
      3,
    );
    for (const r of results) expect(r.garments).toContain(shirt);
  });

  it('returns nothing without enough garments', () => {
    expect(
      generateOutfits([g('tshirt', '#ffffff')], { season: 'summer' }),
    ).toEqual([]);
  });

  it('scores clashing colours lower than harmonious ones', () => {
    const calm = scoreOutfit(
      [g('tshirt', '#ffffff'), g('jeans', '#4a6b8f'), g('sneakers', '#ffffff')],
      { season: 'spring', temperature: 22 },
    );
    const clash = scoreOutfit(
      [g('tshirt', '#e01b1b'), g('jeans', '#1bc01b'), g('sneakers', '#7a1be0')],
      { season: 'spring', temperature: 22 },
    );
    expect(calm.score).toBeGreaterThan(clash.score);
  });
});

describe('trend colours', () => {
  const trends = [
    { name: 'Verde militar', colors: ['#3f4a2f'], styles: [], categories: [] },
  ];
  it('does not mistake chocolate brown for military green', () => {
    const r = scoreOutfit(
      [g('boots', '#3f2a1d'), g('tshirt', '#ffffff'), g('jeans', '#4a6b8f')],
      { season: 'autumn', trends },
    );
    expect(r.reasons.map((x) => x.args?.trend ?? '').join(' ')).not.toContain(
      'Verde militar',
    );
  });
  it('recognises a garment in the trend colour', () => {
    const r = scoreOutfit(
      [g('jacket', '#404b30'), g('tshirt', '#ffffff'), g('jeans', '#4a6b8f')],
      { season: 'autumn', trends },
    );
    expect(r.reasons.map((x) => x.args?.trend ?? '').join(' ')).toContain(
      'Verde militar',
    );
  });
});

describe('variety', () => {
  it('prefers suggestions built around different main pieces', () => {
    const many = [
      ...wardrobe,
      g('trousers', '#6f7378'),
      g('skirt', '#171717'),
      g('dress', '#151515'),
    ];
    const results = generateOutfits(
      many,
      { season: 'autumn', temperature: 16, random: seededRandom(11) },
      3,
    );
    const bodies = results.map(
      (r) =>
        r.garments.find((x) =>
          ['bottom', 'onepiece'].includes(category(x.category).slot),
        )?.id,
    );
    expect(new Set(bodies).size).toBe(3);
  });
});
