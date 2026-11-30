import {
  colorDistance,
  colorName,
  rgbToHex,
  type Rgb,
} from '../colors/color-utils.js';

export interface ColorAnalysis {
  primary: string;
  primaryName: string;
  secondary: string | null;
  palette: { hex: string; name: string; share: number }[];
}

interface Cluster {
  center: Rgb;
  weight: number;
}

function kmeans(
  points: Rgb[],
  weights: number[],
  k: number,
  iterations = 12,
): Cluster[] {
  if (!points.length) return [];
  // Deterministic k-means++-style init: start from the heaviest point and keep
  // picking the point farthest from the chosen centers.
  let start = 0;
  weights.forEach((w, i) => (w > weights[start] ? (start = i) : null));
  const centers: Rgb[] = [points[start]];
  while (centers.length < k) {
    let far = 0;
    let farD = -1;
    points.forEach((p, i) => {
      const d = Math.min(...centers.map((c) => sq(p, c)));
      if (d > farD) {
        farD = d;
        far = i;
      }
    });
    if (farD <= 0) break;
    centers.push(points[far]);
  }

  const assign = Array.from({ length: points.length }, () => 0);
  for (let it = 0; it < iterations; it++) {
    points.forEach((p, i) => {
      let best = 0;
      let bestD = Infinity;
      centers.forEach((c, j) => {
        const d = sq(p, c);
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      });
      assign[i] = best;
    });
    const sums = centers.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => {
      const s = sums[assign[i]];
      const w = weights[i];
      s[0] += p[0] * w;
      s[1] += p[1] * w;
      s[2] += p[2] * w;
      s[3] += w;
    });
    sums.forEach((s, j) => {
      if (s[3] > 0) centers[j] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
    });
  }
  const totals = centers.map(() => 0);
  points.forEach((_, i) => (totals[assign[i]] += weights[i]));
  return centers.map((center, j) => ({ center, weight: totals[j] }));
}

const sq = (a: Rgb, b: Rgb) =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/**
 * Finds the colours of the garment in a small RGBA image.
 *
 * Photos usually show the garment roughly centred on a fairly uniform
 * background (a bed, a wall, the floor). The background colour is estimated
 * from the border of the image and pixels close to it are ignored; the rest
 * are weighted towards the centre and clustered.
 */
export function analyzePixels(
  data: Uint8Array | Buffer,
  width: number,
  height: number,
  channels: number,
): ColorAnalysis {
  const border: Rgb[] = [];
  const borderW: number[] = [];
  const bw = Math.max(1, Math.round(Math.min(width, height) * 0.06));
  const px = (x: number, y: number): [Rgb, number] => {
    const i = (y * width + x) * channels;
    const alpha = channels === 4 ? data[i + 3] / 255 : 1;
    return [[data[i], data[i + 1], data[i + 2]], alpha];
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < bw || y < bw || x >= width - bw || y >= height - bw) {
        const [rgb, a] = px(x, y);
        if (a > 0.5) {
          border.push(rgb);
          borderW.push(1);
        }
      }
    }
  }
  const bgClusters = kmeans(border, borderW, 2).sort(
    (a, b) => b.weight - a.weight,
  );
  const totalBorder = border.length || 1;
  // Only treat the border as background when it is fairly uniform.
  const backgrounds = bgClusters
    .filter((c) => c.weight / totalBorder > 0.3)
    .map((c) => c.center);

  const points: Rgb[] = [];
  const weights: number[] = [];
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const maxR = Math.hypot(cx, cy);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [rgb, a] = px(x, y);
      if (a < 0.5) continue;
      if (backgrounds.some((bg) => colorDistance(rgb, bg) < 14)) continue;
      const r = Math.hypot(x - cx, y - cy) / maxR;
      points.push(rgb);
      weights.push(1.2 - r);
    }
  }

  // If background removal ate almost everything (garment same colour as the
  // background, or a flat-lay that fills the frame), fall back to all pixels.
  if (points.length < width * height * 0.05) {
    points.length = 0;
    weights.length = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const [rgb] = px(x, y);
        const r = Math.hypot(x - cx, y - cy) / maxR;
        points.push(rgb);
        weights.push(1.2 - r);
      }
    }
  }

  const clusters = mergeSimilar(kmeans(points, weights, 5)).sort(
    (a, b) => b.weight - a.weight,
  );
  const total = clusters.reduce((s, c) => s + c.weight, 0) || 1;
  const palette = clusters
    .filter((c) => c.weight / total >= 0.04)
    .slice(0, 5)
    .map((c) => {
      const hex = rgbToHex(c.center);
      return {
        hex,
        name: colorName(hex),
        share: Math.round((c.weight / total) * 100) / 100,
      };
    });

  const primary = palette[0] ?? { hex: '#808080', name: 'Gris', share: 1 };
  const second = palette[1];
  return {
    primary: primary.hex,
    primaryName: primary.name,
    secondary: second && second.share >= 0.15 ? second.hex : null,
    palette,
  };
}

function mergeSimilar(clusters: Cluster[]): Cluster[] {
  const out: Cluster[] = [];
  for (const c of clusters.filter((c) => c.weight > 0)) {
    const near = out.find((o) => colorDistance(o.center, c.center) < 12);
    if (near) {
      const w = near.weight + c.weight;
      near.center = near.center.map(
        (v, i) => (v * near.weight + c.center[i] * c.weight) / w,
      ) as Rgb;
      near.weight = w;
    } else {
      out.push({ ...c });
    }
  }
  return out;
}
