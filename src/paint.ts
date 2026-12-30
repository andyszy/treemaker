/** The colors of shaders.ts before any light falls on them, for trees that three.js or another engine lights. Keep the two in step. */
import { CHERRY, CONE, coniferForm, EVERGREEN, IPE, JACARANDA, KANZAN, LAYERED, LIVEOAK, OLIVE, OPEN, OVAL, PALM, PARASOL, RED, ROUND, SCRUB, SLENDER, SPREADING, STRAWBERRY, UMBRELLA, WEEPING, BANYAN, BOTTLEBRUSH, COLUMN } from "./shapes.js";

type Color = [r: number, g: number, b: number];
const fract = (n: number) => n - Math.floor(n), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Color, b: Color, t: number) => a.map((v, i) => mix(v, b[i], t)) as Color;
const times = (a: Color, b: Color) => a.map((v, i) => v * b[i]) as Color;

const TINT: Record<number, Color> = {
  [PALM]: [1.02, 1.08, 0.88], [COLUMN]: [0.70, 0.82, 0.80], [SLENDER]: [1.22, 1.20, 1.02], [SPREADING]: [1.20, 1.16, 0.96], [OVAL]: [0.74, 0.92, 0.72],
  [LAYERED]: [1.20, 1.28, 0.88], [JACARANDA]: [1.20, 1.28, 0.88], [IPE]: [1.20, 1.28, 0.88], [UMBRELLA]: [1.09, 1.23, 0.89], [PARASOL]: [0.56, 0.72, 0.69],
  [BANYAN]: [0.78, 0.99, 0.78], [LIVEOAK]: [0.76, 0.85, 0.73], [EVERGREEN]: [0.62, 0.75, 0.66], [WEEPING]: [1.10, 1.20, 0.92], [STRAWBERRY]: [0.74, 0.88, 0.66],
};
export function leafColor(shape: number, seed: number): Color {
  const own = fract(seed * 91.7), green = blend([0.22, 0.28, 0.15], [0.34, 0.37, 0.21], own);
  if (shape === CONE) return times(times(green, [0.72, 0.84, 0.92]), blend([0.89, 0.94, 1.02], [1.12, 1.06, 0.97], own));
  if (shape === ROUND) return times(green, blend([0.70, 0.87, 0.92], [1.05, 1.10, 0.86], fract(own * 7.3)));
  if (shape === RED) return blend([0.27, 0.12, 0.14], [0.36, 0.16, 0.18], own);
  if (shape === OPEN) return blend(green, [0.37, 0.42, 0.34], 0.75);
  if (shape === OLIVE) return blend(green, [0.43, 0.46, 0.38], 0.75);
  if (shape === SCRUB) return blend(times(green, [0.80, 0.89, 0.81]), [0.305, 0.33, 0.26], 0.35 + 0.4 * fract(own * 5.1));
  if (shape === BOTTLEBRUSH) return times(green, [0.86, 0.93, 0.92]);
  return times(green, TINT[shape] ?? [1, 1, 1]);
}

const WOOD: Record<number, Color> = {
  [PALM]: [0.45, 0.40, 0.33], [SLENDER]: [0.74, 0.73, 0.69], [SPREADING]: [0.55, 0.53, 0.42], [OPEN]: [0.70, 0.64, 0.56], [PARASOL]: [0.42, 0.29, 0.22], [BANYAN]: [0.49, 0.44, 0.38],
  [CHERRY]: [0.32, 0.26, 0.24], [KANZAN]: [0.32, 0.26, 0.24], [JACARANDA]: [0.32, 0.26, 0.24], [IPE]: [0.32, 0.26, 0.24],
  [EVERGREEN]: [0.45, 0.42, 0.38], [OLIVE]: [0.45, 0.42, 0.37], [STRAWBERRY]: [0.60, 0.27, 0.17],
};
export function woodColor(shape: number, seed: number): Color {
  if (shape === CONE) return coniferForm(seed) === 0 ? [0.45, 0.27, 0.155] : coniferForm(seed) === 1 ? [0.45, 0.265, 0.17] : [0.34, 0.29, 0.24];
  return WOOD[shape] ?? [0.34, 0.29, 0.24];
}

export function petalColor(shape: number, seed: number): Color {
  const own = fract(seed * 91.7);
  if (shape === KANZAN) return blend([0.95, 0.36, 0.55], [0.98, 0.47, 0.64], own);
  if (shape === JACARANDA) return blend([0.51, 0.42, 0.72], [0.64, 0.54, 0.84], own);
  if (shape === IPE) return blend([0.95, 0.70, 0.06], [1.02, 0.82, 0.14], own);
  return blend([0.95, 0.84, 0.88], [1.02, 0.95, 0.96], own);
}
