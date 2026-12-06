export type Rgb = [number, number, number];
export interface Hsl {
  h: number; // 0-360
  s: number; // 0-1
  l: number; // 0-1
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.max(0, Math.min(255, Math.round(v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

export function rgbToHsl([r, g, b]: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export const hexToHsl = (hex: string) => rgbToHsl(hexToRgb(hex));

export function rgbToLab([r, g, b]: Rgb): [number, number, number] {
  const lin = (c: number) => {
    const v = c / 255;
    return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92;
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const x = (lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047;
  const y = lr * 0.2126 + lg * 0.7152 + lb * 0.0722;
  const z = (lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** Perceptual distance (CIE76). ~2.3 is a just-noticeable difference. */
export function colorDistance(a: Rgb | string, b: Rgb | string): number {
  const la = rgbToLab(typeof a === 'string' ? hexToRgb(a) : a);
  const lb = rgbToLab(typeof b === 'string' ? hexToRgb(b) : b);
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

/** [catalog key (colors.*), Spanish name stored with the garment, reference colour] */
const NAMED_COLORS: [string, string, string][] = [
  ['black', 'Negro', '#111111'],
  ['darkGrey', 'Gris oscuro', '#4a4a4a'],
  ['grey', 'Gris', '#8c8c8c'],
  ['lightGrey', 'Gris claro', '#c8c8c8'],
  ['white', 'Blanco', '#f7f7f5'],
  ['ecru', 'Crudo', '#efe6d2'],
  ['beige', 'Beige', '#d8c3a0'],
  ['camel', 'Camel', '#b98a4f'],
  ['brown', 'Marrón', '#6b4423'],
  ['chocolate', 'Chocolate', '#3f2a1d'],
  ['khaki', 'Caqui', '#a39b6a'],
  ['olive', 'Verde oliva', '#5b6236'],
  ['military', 'Verde militar', '#3f4a2f'],
  ['green', 'Verde', '#2e8b57'],
  ['mint', 'Verde menta', '#a8e0c2'],
  ['bottleGreen', 'Verde botella', '#0f4d32'],
  ['turquoise', 'Turquesa', '#30b5b0'],
  ['navy', 'Azul marino', '#1b2a4a'],
  ['blue', 'Azul', '#2f5fb3'],
  ['denim', 'Azul vaquero', '#4a6b8f'],
  ['lightBlue', 'Azul claro', '#9cc3e6'],
  ['electricBlue', 'Azul eléctrico', '#1f4fff'],
  ['purple', 'Morado', '#5e2b7e'],
  ['lilac', 'Lila', '#b9a2d6'],
  ['pink', 'Rosa', '#e88aa8'],
  ['dustyPink', 'Rosa palo', '#e9c2c0'],
  ['fuchsia', 'Fucsia', '#d0217a'],
  ['red', 'Rojo', '#c62828'],
  ['burgundy', 'Burdeos', '#6d1a2a'],
  ['coral', 'Coral', '#f27a5e'],
  ['orange', 'Naranja', '#ef7d1a'],
  ['mustard', 'Mostaza', '#cf9f2a'],
  ['yellow', 'Amarillo', '#f2d33b'],
  ['terracotta', 'Teja', '#a8492c'],
];

function nearestColor(hex: string) {
  let best = NAMED_COLORS[0];
  let bestD = Infinity;
  for (const entry of NAMED_COLORS) {
    const d = colorDistance(hex, entry[2]);
    if (d < bestD) {
      bestD = d;
      best = entry;
    }
  }
  return best;
}

/** Key of the nearest named colour, to translate with `colors.<key>`. */
export function colorKey(hex: string): string {
  return nearestColor(hex)[0];
}

/** Spanish name of the nearest named colour (stored with each garment). */
export function colorName(hex: string): string {
  return nearestColor(hex)[1];
}

/** Black, white, greys, beige/camel/brown, navy and denim combine with almost anything. */
export function isNeutral(hex: string): boolean {
  const { h, s, l } = hexToHsl(hex);
  if (s < 0.15 || l < 0.12 || l > 0.92) return true;
  // Earth tones: low-medium saturation oranges/browns.
  if (h >= 20 && h <= 50 && s < 0.55 && l < 0.8) return true;
  // Navy and denim blues.
  if (h >= 200 && h <= 235 && (l < 0.3 || s < 0.4)) return true;
  return false;
}

function hueDiff(a: number, b: number) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/**
 * How well two colours go together, from 0 (clash) to 1 (great match),
 * following classic colour-wheel rules.
 */
export function harmony(a: string, b: string): number {
  const na = isNeutral(a);
  const nb = isNeutral(b);
  if (na && nb) return 0.9;
  if (na || nb) return 0.85;
  const ha = hexToHsl(a);
  const hb = hexToHsl(b);
  const d = hueDiff(ha.h, hb.h);
  if (d <= 15) {
    // Monochrome: nicer with contrast in lightness.
    return Math.abs(ha.l - hb.l) > 0.15 ? 0.85 : 0.7;
  }
  if (d <= 45) return 0.75; // analogous
  if (d >= 160) return 0.7; // complementary
  if (d >= 110 && d <= 130) return 0.55; // triadic
  // In between: clashing unless one of them is muted.
  const muted = Math.min(ha.s, hb.s) < 0.35 || Math.max(ha.l, hb.l) > 0.82;
  return muted ? 0.5 : 0.2;
}
