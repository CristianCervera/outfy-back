import { segmentGarment } from './segmentation.js';

/** A garment-like shape on a lit, slightly noisy background. */
function photo(
  size: number,
  bg: (x: number, y: number) => number[],
  fg: number[],
  inside: (x: number, y: number) => boolean,
) {
  const data = new Uint8Array(size * size * 3);
  let seed = 7;
  const noise = () =>
    ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 6;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const c = inside(x, y) ? fg : bg(x, y);
      data.set(
        c.map((v) => Math.max(0, Math.min(255, v + noise()))),
        (y * size + x) * 3,
      );
    }
  }
  return data;
}

const tshirt = (x: number, y: number) =>
  (y > 40 && y < 160 && x > 60 && x < 140) ||
  (y > 40 && y < 80 && x > 25 && x < 175);

describe('segmentGarment', () => {
  it('cuts a garment out of a background with a lighting gradient', () => {
    const size = 200;
    const data = photo(
      size,
      (x, y) => [235 - y * 0.25, 232 - y * 0.25, 226 - x * 0.1],
      [200, 30, 40],
      tshirt,
    );
    const seg = segmentGarment(data, size, size, 3)!;
    expect(seg).not.toBeNull();
    let inter = 0;
    let union = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const a = tshirt(x, y);
        const b = seg.mask[y * size + x] > 0;
        if (a && b) inter++;
        if (a || b) union++;
      }
    }
    expect(inter / union).toBeGreaterThan(0.95);
    expect(seg.box.left).toBeGreaterThanOrEqual(23);
    expect(seg.box.top).toBeGreaterThanOrEqual(38);
  });

  it('gives up when the garment fills the whole frame', () => {
    const size = 120;
    const data = photo(
      size,
      () => [27, 42, 74],
      [27, 42, 74],
      () => false,
    );
    expect(segmentGarment(data, size, size, 3)).toBeNull();
  });

  it('gives up when the garment is the same colour as the background', () => {
    const size = 160;
    const data = photo(size, () => [240, 240, 238], [242, 241, 239], tshirt);
    expect(segmentGarment(data, size, size, 3)).toBeNull();
  });

  it('uses the transparency of images that already have it', () => {
    const size = 100;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size; i++) {
      const x = i % size;
      const y = Math.floor(i / size);
      const inside = x > 30 && x < 70 && y > 20 && y < 80;
      data.set([50, 90, 160, inside ? 255 : 0], i * 4);
    }
    const seg = segmentGarment(data, size, size, 4)!;
    expect(seg.box).toEqual({ left: 31, top: 21, width: 39, height: 59 });
  });
});
