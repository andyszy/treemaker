/** One tree as ordinary three.js meshes, for any lights, any scene and any file format. */
import * as THREE from "three";
import { growTree, type Level } from "./grow.js";
import { leafColor, petalColor, woodColor } from "./paint.js";
import type { Pictures } from "./pictures.js";
import { plantBy, plantOf, shapeNumber } from "./plants.js";
import { BANYAN, blooms, BOTTLEBRUSH, CONE, coniferForm, type Form, LIVEOAK, ROUND, SCRUB, seedOf, type Shape, UMBRELLA } from "./shapes.js";

/** A name ("Quercus agrifolia"), an id from the catalog ("quercus-agrifolia") or just a shape. */
export type PlantLike = string | { shape: Shape; leaves?: "green" | "red"; form?: Form };
export type TreeOptions = {
  /** In meters. */
  height?: number;
  /** Any whole number. Each grows its own tree. */
  seed?: number;
  /** 0 has every leaf, 1 a third of the sprays and 2 a sixth, each made larger. */
  detail?: Level;
  /** How much of a cherry, jacaranda or ipê is in flower, from 0 to 1. */
  bloom?: number;
  /** How wide the crown is, in meters. Without it, each seed has its own. */
  width?: number;
  /** How far the crown leans away from the trunk's foot along x and z, in meters. */
  lean?: [x: number, z: number];
  /** How many of a banyan's hanging roots reach the ground, from 0 (none) to 1. */
  roots?: number;
};

/** The number of a plant's shape, and its form if it is a conifer. A name that the catalog doesn't have is a round tree. */
export function looksOf(plant: PlantLike): { shape: number; form?: Form } {
  const found = typeof plant === "string" ? plantBy(plant) ?? plantOf(plant) : plant;
  return found ? { shape: shapeNumber(found), form: found.form } : { shape: ROUND };
}

const fract = (n: number) => n - Math.floor(n), mix = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
const UP = new THREE.Vector3(0, 1, 0);
type Corner = { p: THREE.Vector3; n: THREE.Vector3; u: number; v: number; light: number; layer: number };

/** What the vertex shader does to a conifer: it moves each whole whorl, wood and needles together, so one model makes four trees. */
function whorl(c: Corner, leaf: boolean, form: number, seed: number) {
  const { p, n } = c, root = leaf ? -1 - c.layer : c.light;
  if (root > 0) {
    const t = THREE.MathUtils.clamp((root - 0.12) / 0.88, 0, 1), reach = Math.hypot(p.x, p.z);
    let lift = (fract(seed * 31.3) - 0.5) * 0.08, wide = 1;
    if (form === 0) {
      p.y = mix(root, p.y, 0.72) + 1.15 * reach * reach;
      p.x *= 0.88; p.z *= 0.88;
      if (leaf) {
        const u = (fract(c.u * 4) - 0.0625) / 0.875, flat = Math.hypot(n.x, n.z) || 1, out = (1 - u) * (1 - root) * 0.066 / flat;
        p.x += n.x * out; p.z += n.z * out;
        if (c.v > 0.75) c.u += 0.5;
        n.y -= 0.14; n.normalize();
      }
      lift += 0.30 + 0.31 * t;
      wide = 0.79 + t * (1.85 + 0.6 * t);
    } else if (form === 1) {
      p.y -= reach * 0.22;
      if (leaf) {
        p.x *= 0.93 + 0.18 * root; p.z *= 0.93 + 0.18 * root;
        if (c.v < 0.75) { c.u = (1 + fract(c.u * 4)) / 4; c.v = (3 + fract(c.v * 4)) / 4; }
        c.light *= 1.02;
      }
      lift += 0.025;
      wide = 0.77 + 0.12 * t;
    } else if (form === 2) { lift += 0.12; wide = 1.04; }
    else { lift = -0.087 + 0.32 * lift; wide = 1.11 - 0.16 * t; }
    p.x *= wide; p.z *= wide;
    p.y = THREE.MathUtils.clamp(p.y + lift * (1 - root), 0.01, 1);
  }
  if (!leaf && form === 1) { c.layer = 1; c.v *= 0.5; }
}

export type Parts = {
  bark: THREE.BufferGeometry; leaves: THREE.BufferGeometry; flowers?: THREE.BufferGeometry;
  /** Which of the four barks it has. */
  layer: number;
  /** Which of the sixteen sprays its leaves use, in the order that they are packed in, `across` to a side. */
  tiles: number[]; across: number;
};

/** The tree as geometry, in meters, with its foot at 0. It needs no pictures and no browser. The colors are linear, as three.js and glTF expect. */
export function treeParts(plant: PlantLike, { height = 10, seed = 1, detail = 0, bloom = 0, roots = 1, width, lean = [0, 0] }: TreeOptions = {}): Parts {
  const { shape, form: asked } = looksOf(plant), own = seedOf(seed, asked), form = shape === CONE ? coniferForm(own) : -1;
  const grown = growTree(shape, seed, detail, roots), { position, aOffset, normal, uv, aBough, aLeaf } = grown.attributes, index = grown.index!;
  const turn = own * 43, tilt = (fract(own * 7.1) - 0.5) * 0.09;
  const green = leafColor(shape, own), wood = woodColor(shape, own), petal = petalColor(shape, own), tiles: number[] = [];
  let layer = 0, wide = 0.85 + 0.4 * fract(own * 17.3);
  if (width) {
    let reach = 0;
    for (let i = 0; i < position.count; i++) if (aLeaf.getX(i) > 0.5) reach = Math.max(reach, Math.hypot(position.getX(i) + aOffset.getX(i), position.getZ(i) + aOffset.getZ(i)));
    // The corners of a spray have no leaves.
    wide = width / 1.76 / reach / height;
  }
  const corners: (Corner & { leaf: boolean; flower: boolean; color: number[]; tile: number })[] = [];
  for (let i = 0; i < position.count; i++) {
    const leaf = aLeaf.getX(i) > 0.5, beat = aBough.getZ(i);
    const c: Corner = {
      p: new THREE.Vector3().fromBufferAttribute(position, i).add(new THREE.Vector3().fromBufferAttribute(aOffset, i)), n: new THREE.Vector3().fromBufferAttribute(normal, i),
      u: uv.getX(i), v: uv.getY(i), light: aBough.getX(i), layer: aBough.getW(i),
    };
    const { p, n } = c;
    if (form >= 0) whorl(c, leaf, form, own);
    // The underside of a broad skirt fills the view up close.
    if (leaf && detail && [UMBRELLA, BANYAN, LIVEOAK, SCRUB].includes(shape)) { n.y -= 0.29; n.normalize(); }
    const up = p.y;
    if (shape === ROUND) {
      const habit = mix(1, mix(0.74, 1.26, fract(own * 23.7)) * (1 + mix(-1, 1, fract(own * 57.1)) * (up - 0.62)), smooth(up, 0.1, 0.3));
      p.x *= habit; p.z *= habit;
    }
    if (form >= 0) p.x += tilt * up;
    p.x *= wide; p.z *= wide;
    p.applyAxisAngle(UP, -turn); n.applyAxisAngle(UP, -turn);
    // A shrub of the dry hills has no trunk to see.
    if (shape === SCRUB) p.y -= 0.24;
    p.multiplyScalar(height);
    if (lean[0] || lean[1]) { const far = Math.hypot(p.x, p.z) / height, k = 1 - (1 - smooth(far, 0.08, 0.5)) * (1 - smooth(up, 0.32, 0.65)); p.x += lean[0] * k; p.z += lean[1] * k; }
    const flower = leaf && blooms(shape) && fract(beat * 57.3) < bloom, rise = mix(0.62, 1.05, smooth(up, 0.25, 0.85));
    let paint = wood.map((k) => k * (255 / 144) * 0.95), tile = -1;
    if (leaf) {
      const warmth = fract(beat * 7.7) * 0.65 + THREE.MathUtils.clamp(c.light - 0.45, 0, 1) * 0.35;
      const open = c.light * (0.9 + 0.2 * fract(beat * 23.1)) * rise, tone = [mix(0.89, 1.11, warmth), mix(0.95, 1.05, warmth), mix(1.1, 0.9, warmth)];
      const brush = shape === BOTTLEBRUSH && fract(beat * 41.7) < 0.24, base = brush ? [0.62, 0.10, 0.11] : green;
      paint = flower ? petal.map((k) => k * (0.72 + 0.28 * Math.min(1.2, c.light)) * rise) : base.map((k, j) => k * (255 / 144) * 1.12 * tone[j] * open);
      if (!flower) {
        tile = Math.floor(c.v * 4) * 4 + Math.floor(c.u * 4);
        if (!tiles.includes(tile)) tiles.push(tile);
      }
      c.u = fract(c.u * 4); c.v = fract(c.v * 4);
      if (flower) { c.u = (c.u - 0.0625) / 0.875; c.v = (c.v - 0.0625) / 0.875; }
    } else layer = c.layer;
    corners.push({ ...c, leaf, flower, tile, color: paint.map((k) => Math.min(1, k) ** 2.2) });
  }
  tiles.sort((a, b) => a - b);
  const across = tiles.length > 4 ? 4 : tiles.length > 1 ? 2 : 1;
  const part = (wanted: (c: (typeof corners)[number]) => boolean, twoSided: boolean) => {
    const at = new Map<number, number>(), position: number[] = [], normal: number[] = [], uv: number[] = [], color: number[] = [], faces: number[] = [];
    for (let f = 0; f < index.count; f += 3) {
      if (!wanted(corners[index.getX(f)])) continue;
      const face = [0, 1, 2].map((k) => {
        const i = index.getX(f + k), known = at.get(i);
        if (known !== undefined) return known;
        const c = corners[i], j = position.length / 3, slot = tiles.indexOf(c.tile);
        position.push(c.p.x, c.p.y, c.p.z); normal.push(c.n.x, c.n.y, c.n.z); color.push(...c.color);
        if (slot < 0) uv.push(c.u, c.v);
        else uv.push((slot % across + c.u) / across, (Math.floor(slot / across) + c.v) / across);
        at.set(i, j);
        return j;
      });
      faces.push(...face);
      // Both sides of a leaf get the light of the crown it belongs to, so its back can't be the same triangle turned around.
      if (twoSided) faces.push(face[0], face[2], face[1]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
    g.setIndex(faces);
    return g;
  };
  grown.dispose();
  return {
    bark: part((c) => !c.leaf, false), leaves: part((c) => c.leaf && !c.flower, true),
    ...(corners.some((c) => c.flower) && { flowers: part((c) => c.flower, true) }), layer, tiles, across,
  };
}

function canvas(width: number, height = width) {
  const c = document.createElement("canvas");
  c.width = width; c.height = height;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}
function texture(source: HTMLCanvasElement, color: boolean, repeat = false) {
  const t = new THREE.CanvasTexture(source);
  t.flipY = false;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  return t;
}
/** Red and green hold a slope. The third channel is something else in these files, so work out the height of the normal. */
function normals(brush: CanvasRenderingContext2D, size: number) {
  const picture = brush.getImageData(0, 0, size, size), { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const x = data[i] / 127.5 - 1, y = data[i + 1] / 127.5 - 1;
    data[i + 2] = Math.round(127.5 + 127.5 * Math.sqrt(Math.max(0, 1 - x * x - y * y)));
  }
  brush.putImageData(picture, 0, 0);
}
/** A spray of five-petaled flowers, drawn once. */
function blossom() {
  const [c, brush] = canvas(256);
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 95; i++) {
    const a = i * 2.39996, away = Math.sqrt((i + 0.5) / 95) * 112, x = 128 + Math.cos(a) * away, y = 128 + Math.sin(a) * away;
    if (r() < 0.45 * away / 112) continue;
    const size = 10 + 4 * r(), turn = r() * 6.28, shade = Math.round(214 + 41 * r());
    brush.fillStyle = `rgb(${shade} ${shade} ${shade})`;
    for (let k = 0; k < 5; k++) { brush.beginPath(); brush.arc(x + Math.cos(turn + k * 1.2566) * size * 0.55, y + Math.sin(turn + k * 1.2566) * size * 0.55, size * 0.5, 0, 7); brush.fill(); }
    brush.fillStyle = "rgb(196 158 160)";
    brush.beginPath(); brush.arc(x, y, size * 0.2, 0, 7); brush.fill();
  }
  return texture(c, true);
}

/** A tree to add to any scene. Its materials are three.js's own, so your lights, shadows and fog work, and GLTFExporter can save it. Call `dispose` when you no longer need it. */
export function createTree(plant: PlantLike, pictures: Pictures, options: TreeOptions = {}) {
  const parts = treeParts(plant, options), { leaves, bark } = pictures.images, tile = leaves.width / 4, wood = bark.width;
  const [sheet, brush] = canvas(tile * parts.across);
  for (const [i, t] of parts.tiles.entries()) brush.drawImage(leaves, t % 4 * tile, Math.floor(t / 4) * tile, tile, tile, i % parts.across * tile, Math.floor(i / parts.across) * tile, tile, tile);
  const [skin, a] = canvas(wood), [bumps, b] = canvas(wood);
  a.drawImage(bark, 0, parts.layer * wood, wood, wood, 0, 0, wood, wood);
  b.drawImage(bark, 0, (parts.layer + 4) * wood, wood, wood, 0, 0, wood, wood);
  normals(b, wood);
  const group = new THREE.Group(), made: { dispose(): void }[] = [];
  const add = (name: string, g: THREE.BufferGeometry, own: THREE.MeshPhysicalMaterialParameters) => {
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ name, vertexColors: true, roughness: 0.95, metalness: 0, /* Leaves are dark, and the usual sheen turns them gray. */ specularIntensity: 0.12, ...own }));
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m);
    made.push(g, m.material, ...[m.material.map, m.material.normalMap].filter((t) => t !== null));
  };
  add("bark", parts.bark, { map: texture(skin, true, true), normalMap: texture(bumps, false, true), /* glTF measures green upward and three.js downward, and the exporter knows. */ normalScale: new THREE.Vector2(1, -1) });
  if (parts.leaves.index!.count) add("leaves", parts.leaves, { map: texture(sheet, true), alphaTest: 0.5 });
  if (parts.flowers) add("flowers", parts.flowers, { map: blossom(), alphaTest: 0.5 });
  return Object.assign(group, { dispose() { for (const m of made) m.dispose(); } });
}
