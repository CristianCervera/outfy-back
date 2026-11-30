import { colorDistance } from '../colors/color-utils.js';
import { analyzePixels } from './image-analysis.js';

function image(
  size: number,
  bg: [number, number, number],
  fg: [number, number, number],
  fgBox: number,
) {
  const data = new Uint8Array(size * size * 3);
  const start = Math.floor((size - fgBox) / 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inside =
        x >= start && x < start + fgBox && y >= start && y < start + fgBox;
      const c = inside ? fg : bg;
      data.set(c, (y * size + x) * 3);
    }
  }
  return data;
}

describe('analyzePixels', () => {
  it('ignores a uniform background and finds the garment colour', () => {
    const red: [number, number, number] = [200, 30, 40];
    const result = analyzePixels(
      image(48, [240, 240, 240], red, 26),
      48,
      48,
      3,
    );
    expect(colorDistance(result.primary, red)).toBeLessThan(5);
    expect(result.primaryName).toBe('Rojo');
  });

  it('falls back to all pixels when the garment fills the frame', () => {
    const navy: [number, number, number] = [27, 42, 74];
    const result = analyzePixels(image(32, navy, navy, 10), 32, 32, 3);
    expect(result.primaryName).toBe('Azul marino');
  });
});
