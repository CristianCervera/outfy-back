import { rgbToLab, type Rgb } from '../colors/color-utils.js';

/**
 * Separates a garment from the background of a phone photo, without any
 * machine-learning model, for photos of a garment laid on a fairly plain
 * surface (bed, floor, wall, table).
 *
 * 1. The background is modelled from the pixels along the image border.
 * 2. It grows inwards from the border: a pixel joins the background when it
 *    is close to its background neighbour (small local step, which follows
 *    lighting gradients and fabric/wood textures) and not too far from the
 *    background model (which stops the growth at the garment's outline).
 * 3. Specks are removed and only the main garment (plus large pieces, such
 *    as a pair of shoes) is kept.
 *
 * Returns a mask (255 = garment) or null when the result is implausible, so
 * the caller can keep the original photo instead.
 */
export interface SegmentationResult {
  mask: Uint8Array;
  width: number;
  height: number;
  /** Fraction of the image covered by the garment. */
  coverage: number;
  /** Bounding box of the garment, in pixels of the mask. */
  box: { left: number; top: number; width: number; height: number };
}

const LOCAL_STEP = 7; // max Lab distance between neighbouring background pixels
const GLOBAL_LIMIT = 30; // max Lab distance from the background model
/** Enclosed areas this close to the model are background seen through the garment (a bag handle). */
const ENCLOSED_LIMIT = 8;

export function segmentGarment(
  data: Uint8Array | Buffer,
  width: number,
  height: number,
  channels: number,
): SegmentationResult | null {
  const n = width * height;
  const lab = new Float32Array(n * 3);
  const alphaKnown = channels === 4;
  for (let i = 0; i < n; i++) {
    const [L, A, B] = rgbToLab([
      data[i * channels],
      data[i * channels + 1],
      data[i * channels + 2],
    ] as Rgb);
    lab[i * 3] = L;
    lab[i * 3 + 1] = A;
    lab[i * 3 + 2] = B;
  }
  const dist = (i: number, j: number) =>
    Math.hypot(
      lab[i * 3] - lab[j * 3],
      lab[i * 3 + 1] - lab[j * 3 + 1],
      lab[i * 3 + 2] - lab[j * 3 + 2],
    );

  // Images that already have transparency (PNG cut-outs) need no work.
  if (alphaKnown) {
    let transparent = 0;
    for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) transparent++;
    if (transparent > n * 0.05) {
      const mask = new Uint8Array(n);
      for (let i = 0; i < n; i++) mask[i] = data[i * 4 + 3] >= 128 ? 255 : 0;
      return finish(mask, width, height);
    }
  }

  // Background model: a few representative border colours.
  const border: number[] = [];
  const bw = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < bw || y < bw || x >= width - bw || y >= height - bw)
        border.push(y * width + x);
    }
  }
  const model = borderModel(border, lab);

  const nearModel = (i: number) => {
    let best = Infinity;
    for (const c of model) {
      const d = Math.hypot(
        lab[i * 3] - c[0],
        lab[i * 3 + 1] - c[1],
        lab[i * 3 + 2] - c[2],
      );
      if (d < best) best = d;
    }
    return best;
  };

  // Region growing from every border pixel that looks like background.
  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (const i of border) {
    if (!bg[i] && nearModel(i) < GLOBAL_LIMIT) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const i = queue[head++];
    const x = i % width;
    const y = (i - x) / width;
    const neighbours = [
      x > 0 ? i - 1 : -1,
      x < width - 1 ? i + 1 : -1,
      y > 0 ? i - width : -1,
      y < height - 1 ? i + width : -1,
    ];
    for (const j of neighbours) {
      if (j < 0 || bg[j]) continue;
      if (dist(i, j) < LOCAL_STEP && nearModel(j) < GLOBAL_LIMIT) {
        bg[j] = 1;
        queue[tail++] = j;
      }
    }
  }

  // Background enclosed by the garment (inside a handle, between straps):
  // grow from pixels that look just like the background, keep sizeable areas.
  const visited = new Uint8Array(n);
  const minEnclosed = Math.round(n * 0.003);
  for (let seed = 0; seed < n; seed++) {
    if (bg[seed] || visited[seed] || nearModel(seed) >= ENCLOSED_LIMIT)
      continue;
    const region = [seed];
    visited[seed] = 1;
    for (let k = 0; k < region.length; k++) {
      const i = region[k];
      const x = i % width;
      const y = (i - x) / width;
      for (const j of [
        x > 0 ? i - 1 : -1,
        x < width - 1 ? i + 1 : -1,
        y > 0 ? i - width : -1,
        y < height - 1 ? i + width : -1,
      ]) {
        if (j < 0 || bg[j] || visited[j]) continue;
        if (dist(i, j) < LOCAL_STEP && nearModel(j) < GLOBAL_LIMIT) {
          visited[j] = 1;
          region.push(j);
        }
      }
    }
    if (region.length >= minEnclosed) for (const i of region) bg[i] = 1;
  }

  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = bg[i] ? 0 : 255;
  // Open (erode + dilate) to cut thin bridges of background noise, then keep the big parts.
  mask = dilate(erode(mask, width, height), width, height);
  mask = keepMainComponents(mask, width, height);
  return finish(mask, width, height);
}

function finish(
  mask: Uint8Array,
  width: number,
  height: number,
): SegmentationResult | null {
  let count = 0;
  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!mask[y * width + x]) continue;
      count++;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  const coverage = count / (width * height);
  // Nothing found, or the "garment" fills the frame (no visible background).
  if (coverage < 0.04 || coverage > 0.9) return null;
  // Touching three or more edges usually means the background leaked in.
  const edges = [
    left === 0,
    top === 0,
    right === width - 1,
    bottom === height - 1,
  ].filter(Boolean).length;
  if (edges >= 3) return null;
  return {
    mask,
    width,
    height,
    coverage,
    box: { left, top, width: right - left + 1, height: bottom - top + 1 },
  };
}

/** Up to three dominant border colours (simple k-means in Lab). */
function borderModel(
  indices: number[],
  lab: Float32Array,
): [number, number, number][] {
  const pts = indices.map(
    (i) =>
      [lab[i * 3], lab[i * 3 + 1], lab[i * 3 + 2]] as [number, number, number],
  );
  const centers: [number, number, number][] = [pts[0]];
  while (centers.length < 3) {
    let far = pts[0];
    let farD = -1;
    for (const p of pts) {
      const d = Math.min(
        ...centers.map((c) =>
          Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]),
        ),
      );
      if (d > farD) {
        farD = d;
        far = p;
      }
    }
    if (farD < 8) break;
    centers.push(far);
  }
  const assign = new Array<number>(pts.length).fill(0);
  for (let it = 0; it < 8; it++) {
    pts.forEach((p, i) => {
      let best = 0;
      let bestD = Infinity;
      centers.forEach((c, k) => {
        const d = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]);
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      });
      assign[i] = best;
    });
    centers.forEach((c, k) => {
      let s0 = 0;
      let s1 = 0;
      let s2 = 0;
      let m = 0;
      pts.forEach((p, i) => {
        if (assign[i] !== k) return;
        s0 += p[0];
        s1 += p[1];
        s2 += p[2];
        m++;
      });
      if (m) centers[k] = [s0 / m, s1 / m, s2 / m];
    });
  }
  // Ignore clusters that are only a small part of the border (a sleeve touching the edge).
  const counts = centers.map((_, k) => assign.filter((a) => a === k).length);
  return centers.filter((_, k) => counts[k] / pts.length > 0.12);
}

function erode(mask: Uint8Array, w: number, h: number) {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      out[i] =
        mask[i] &&
        (x === 0 || mask[i - 1]) &&
        (x === w - 1 || mask[i + 1]) &&
        (y === 0 || mask[i - w]) &&
        (y === h - 1 || mask[i + w])
          ? 255
          : 0;
    }
  }
  return out;
}

function dilate(mask: Uint8Array, w: number, h: number) {
  const out = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      out[i] =
        mask[i] ||
        (x > 0 && mask[i - 1]) ||
        (x < w - 1 && mask[i + 1]) ||
        (y > 0 && mask[i - w]) ||
        (y < h - 1 && mask[i + w])
          ? 255
          : 0;
    }
  }
  return out;
}

/** Keeps the largest connected part and any part at least 15% of its size. */
function keepMainComponents(mask: Uint8Array, w: number, h: number) {
  const label = new Int32Array(mask.length);
  const sizes: number[] = [0];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || label[start]) continue;
    const id = sizes.length;
    let size = 0;
    stack.push(start);
    label[start] = id;
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % w;
      for (const j of [
        x > 0 ? i - 1 : -1,
        x < w - 1 ? i + 1 : -1,
        i - w,
        i + w,
      ]) {
        if (j >= 0 && j < mask.length && mask[j] && !label[j]) {
          label[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(size);
  }
  const biggest = Math.max(0, ...sizes);
  const out = new Uint8Array(mask.length);
  for (let i = 0; i < mask.length; i++) {
    if (label[i] && sizes[label[i]] >= biggest * 0.15) out[i] = 255;
  }
  // Fill small holes inside the garment (specular highlights, prints close to the background colour).
  return fillSmallHoles(out, w, h, Math.round(biggest * 0.02));
}

function fillSmallHoles(
  mask: Uint8Array,
  w: number,
  h: number,
  maxHole: number,
) {
  const seen = new Uint8Array(mask.length);
  const out = mask.slice();
  for (let start = 0; start < mask.length; start++) {
    if (mask[start] || seen[start]) continue;
    const region: number[] = [];
    let touchesEdge = false;
    const stack = [start];
    seen[start] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      region.push(i);
      const x = i % w;
      const y = (i - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touchesEdge = true;
      for (const j of [
        x > 0 ? i - 1 : -1,
        x < w - 1 ? i + 1 : -1,
        y > 0 ? i - w : -1,
        y < h - 1 ? i + w : -1,
      ]) {
        if (j >= 0 && !mask[j] && !seen[j]) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (!touchesEdge && region.length <= maxHole)
      for (const i of region) out[i] = 255;
  }
  return out;
}
