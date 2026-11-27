import { coverUrl } from "../../../lib/media";

export const PALETTE_SIZE = 4;

type Rgb = [number, number, number];
type Hsl = [number, number, number];

const SAMPLE = 32;
const CLUSTERS = 6;
const ROUNDS = 6;
const LIGHTNESS = [0.34, 0.7] as const;
const ACCENT_SHIFTS: Hsl[] = [
  [0, 1, 1],
  [28, 0.9, 0.82],
  [-24, 1.05, 1.12],
  [52, 0.75, 0.95],
];

const cache = new Map<string, Promise<Float32Array>>();

/** Four colours that carry a cover: its most vivid clusters, kept bright enough to glow. */
export function coverPalette(cover: string): Promise<Float32Array> {
  let palette = cache.get(cover);
  if (!palette) {
    palette = sample(coverUrl(cover, true)!).then((pixels) => flatten(dominant(pixels)));
    cache.set(cover, palette);
  }
  return palette;
}

/** A palette turned from the accent the surface wears, for songs without a cover. */
export function accentPalette(surface: Element): Float32Array {
  const [hue, saturation, lightness] = toHsl(parseColor(getComputedStyle(surface).getPropertyValue("--accent")));
  return flatten(ACCENT_SHIFTS.map(([turn, saturate, lighten]) => fromHsl([hue + turn, saturation * saturate, lightness * lighten])));
}

const MONO_LIGHTNESS = [0.82, 0.62, 0.46, 0.7];

/** Greys warmed by the paper colour the surface wears. */
export function monoPalette(surface: Element): Float32Array {
  const [hue, saturation] = toHsl(parseColor(getComputedStyle(surface).getPropertyValue("--paper")));
  return flatten(MONO_LIGHTNESS.map((lightness) => fromHsl([hue, saturation * 0.35, lightness])));
}

async function sample(url: string): Promise<Rgb[]> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const context = new OffscreenCanvas(SAMPLE, SAMPLE).getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, SAMPLE, SAMPLE);
  const { data } = context.getImageData(0, 0, SAMPLE, SAMPLE);
  const pixels: Rgb[] = [];
  for (let offset = 0; offset < data.length; offset += 4) pixels.push([data[offset]! / 255, data[offset + 1]! / 255, data[offset + 2]! / 255]);
  return pixels;
}

function dominant(pixels: Rgb[]): Rgb[] {
  const byLight = pixels.toSorted((a, b) => luma(a) - luma(b));
  const centers = Array.from({ length: CLUSTERS }, (_, index) => byLight[Math.floor(((index + 0.5) * byLight.length) / CLUSTERS)]!);
  let counts = new Array<number>(CLUSTERS).fill(0);
  for (let round = 0; round < ROUNDS; round++) {
    const sums = centers.map((): Rgb => [0, 0, 0]);
    counts = counts.fill(0);
    for (const pixel of pixels) {
      const nearest = closest(centers, pixel);
      counts[nearest]!++;
      for (let channel = 0; channel < 3; channel++) sums[nearest]![channel]! += pixel[channel]!;
    }
    sums.forEach((sum, index) => {
      if (counts[index]) centers[index] = sum.map((value) => value / counts[index]!) as Rgb;
    });
  }
  const ranked = centers
    .map((center, index) => ({ hsl: toHsl(center), weight: counts[index]! }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => vividness(b) - vividness(a));
  return Array.from({ length: PALETTE_SIZE }, (_, index) => {
    const [hue, saturation, lightness] = ranked[index % ranked.length]!.hsl;
    return fromHsl([hue, Math.min(1, saturation * 1.15), clamp(lightness, ...LIGHTNESS)]);
  });
}

function vividness({ hsl: [, saturation, lightness], weight }: { hsl: Hsl; weight: number }) {
  return weight * (0.05 + saturation * saturation) * (1 - Math.abs(lightness - 0.5));
}

function closest(centers: Rgb[], pixel: Rgb) {
  let best = 0;
  let bestDistance = Infinity;
  centers.forEach((center, index) => {
    const distance = (center[0] - pixel[0]) ** 2 + (center[1] - pixel[1]) ** 2 + (center[2] - pixel[2]) ** 2;
    if (distance < bestDistance) [best, bestDistance] = [index, distance];
  });
  return best;
}

function parseColor(css: string): Rgb {
  const context = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true })!;
  context.fillStyle = css;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
  return [red! / 255, green! / 255, blue! / 255];
}

function flatten(colors: Rgb[]) {
  return Float32Array.from(colors.flat());
}

function luma([red, green, blue]: Rgb) {
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function clamp(value: number, low: number, high: number) {
  return Math.min(high, Math.max(low, value));
}

function toHsl([red, green, blue]: Rgb): Hsl {
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const lightness = (high + low) / 2;
  const chroma = high - low;
  if (chroma === 0) return [0, 0, lightness];
  const saturation = chroma / (1 - Math.abs(2 * lightness - 1));
  const sector = high === red ? ((green - blue) / chroma + 6) % 6 : high === green ? (blue - red) / chroma + 2 : (red - green) / chroma + 4;
  return [sector * 60, saturation, lightness];
}

function fromHsl([hue, saturation, lightness]: Hsl): Rgb {
  const chroma = (1 - Math.abs(2 * clamp(lightness, 0, 1) - 1)) * clamp(saturation, 0, 1);
  const turn = (((hue % 360) + 360) % 360) / 60;
  const second = chroma * (1 - Math.abs((turn % 2) - 1));
  const base = clamp(lightness, 0, 1) - chroma / 2;
  const sectors: Rgb[] = [
    [chroma, second, 0],
    [second, chroma, 0],
    [0, chroma, second],
    [0, second, chroma],
    [second, 0, chroma],
    [chroma, 0, second],
  ];
  return sectors[Math.floor(turn) % 6]!.map((channel) => channel + base) as Rgb;
}
