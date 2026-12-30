// From OpenCities, engine/tree-shapes.mjs. Copyright (c) 2026 William Zhu and OpenCities contributors, MIT.

/** The shapes a tree can have. Never move one: OpenCities' map files count on the order. The first stands for "no shape given". */
export const SHAPES = ["usual", "round", "cone", "palm", "column", "slender", "spreading", "oval", "layered", "open", "red", "umbrella", "parasol", "banyan", "liveoak", "cherry", "kanzan", "evergreen", "olive", "bottlebrush", "weeping", "strawberry", "jacaranda", "ipe", "scrub"] as const;
export type Shape = Exclude<(typeof SHAPES)[number], "usual">;
export const USUAL = 0, ROUND = 1, CONE = 2, PALM = 3, COLUMN = 4, SLENDER = 5, SPREADING = 6, OVAL = 7, LAYERED = 8, OPEN = 9, RED = 10;
export const UMBRELLA = 11, PARASOL = 12, BANYAN = 13, LIVEOAK = 14, CHERRY = 15, KANZAN = 16;
export const EVERGREEN = 17, OLIVE = 18, BOTTLEBRUSH = 19, WEEPING = 20, STRAWBERRY = 21, JACARANDA = 22, IPE = 23, SCRUB = 24;

/** The shape whose branches and leaves a tree has. An ipê grows like a jacaranda, and only its flowers differ. A shrub of the dry hills is a small live oak whose trunk is under the ground. */
export const formOf = (shape: number) => (shape === IPE ? JACARANDA : shape === SCRUB ? LIVEOAK : shape);

/** Whether a shape carries flowers when `bloom` is above 0. */
export const blooms = (shape: number) => [CHERRY, KANZAN, JACARANDA, IPE].includes(shape);

/** How a conifer holds its branches. */
export const FORMS = ["pine", "cedar", "fir", "young fir"] as const;
export type Form = (typeof FORMS)[number];
/** The number between 0 and 1 that varies one tree's width, turn and color. A conifer's also picks its form, so this moves it to one with that form. */
export function seedOf(seed: number, form?: Form) {
  const s = Math.abs(Math.sin(seed * 12.9898 + 4.1414) * 43758.5453) % 1;
  if (!form) return s;
  const own = 0.1 + 0.8 * ((s * 71.3) % 1);
  return (Math.floor(s * 19) + (FORMS.indexOf(form) + own) / 4) / 19;
}
export const coniferForm = (seed: number) => Math.floor(((seed * 19) % 1) * 4);
