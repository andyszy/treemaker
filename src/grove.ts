/** Thousands of trees at once. The nearest have every leaf, the next ones fewer and larger sprays, and the far ones a plain crown.
 * The steps between them, and the limits, are OpenCities' (engine/explore/leaves.ts). Copyright (c) 2026 William Zhu and OpenCities contributors, MIT. */
import * as THREE from "three";
import { plainTree } from "./crowns.js";
import { growTree, type Level } from "./grow.js";
import type { Pictures } from "./pictures.js";
import { leafyFragment, leafyVertex, plainFragment, plainVertex } from "./shaders.js";
import { ROUND, seedOf } from "./shapes.js";
import { looksOf, type PlantLike } from "./tree.js";

/** Where a tree stands, in meters. `slope` is how far the ground rises for each meter along x and z. */
export type Spot = { plant: PlantLike; x: number; z: number; y?: number; height: number; seed?: number; slope?: [x: number, z: number] };
export type GroveOptions = {
  pictures: Pictures;
  /** Smooth edges with alpha to coverage. Needs a renderer with `antialias: true`, and an opaque background. */
  cover?: boolean;
  /** Lay a flat shadow on the ground under each tree. Needs a renderer with `stencil: true`, or crossing shadows get darker. */
  shadows?: boolean;
  /** Fewer leaves, for phones. */
  small?: boolean;
  /** How many differently grown trees of each shape. */
  variants?: number;
  /** How far each of the four finer steps may reach, in meters. */
  reach?: [full: number, half: number, few: number, plain: number];
};
/** The most trees at each step, and how far each may reach in meters. */
const DESKTOP = { most: [40, 96, 332, 2500], reach: [44, 80, 200, 700] }, PHONE = { most: [16, 26, 78, 900], reach: [44, 57, 200, 500] };
/** Lists are made again after this many meters. */
const STEP = 4;
/** Alpha says how much of a pixel is covered and must never reach the canvas, or the page behind would shine through the edges. */
const cutout = {
  alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
} as const;

type Row = { x: number; y: number; z: number; tall: number; seed: number; east: number; south: number; shape: number; variant: number; d: number };
type Batch = { level: number; g: THREE.InstancedBufferGeometry; meshes: THREE.Mesh[]; rows: Row[] };

export async function createGrove(spots: Spot[], { pictures, cover = false, shadows = false, small = false, variants = 2, reach = (small ? PHONE : DESKTOP).reach as [number, number, number, number] }: GroveOptions) {
  const { most } = small ? PHONE : DESKTOP, object = new THREE.Group();
  const uniforms = {
    /** Which way the sun is, and the colors of its light and of the sky's. */
    uSun: { value: new THREE.Vector3(-0.62, 0.6, 0.5).normalize() }, uBeam: { value: new THREE.Vector3(1, 0.91, 0.76) }, uShade: { value: new THREE.Vector3(1, 1, 1) },
    /** From 0 to 1: flowers on the plants that have them, snow, and how overcast it is. */
    uBloom: { value: 0 }, uSnow: { value: 0 }, uStorm: { value: 0 },
    /** Seconds of wind. 0 holds the trees still. */
    uWind: { value: 0 },
    /** How dark the shadows on the ground are. */
    uDark: { value: 0.36 },
    uRings: { value: new THREE.Vector4() }, uEye: { value: new THREE.Vector3() },
    uTwigs: { value: pictures.sheet }, uSlopes: { value: pictures.bumps }, uBark: { value: pictures.bark },
  };
  const rows: Row[] = spots.map(({ plant, x, y = 0, z, height, seed = Math.round(x * 31 + z * 57), slope = [0, 0] }) => {
    const { shape, form } = looksOf(plant);
    return { x, y, z, tall: Math.min(99, height) + 100 * shape, seed: seedOf(seed, form), east: slope[0], south: slope[1], shape, variant: Math.abs(seed) % variants, d: 0 };
  });
  const materials: THREE.ShaderMaterial[] = [], batches = new Map<string, Batch>();
  const materialOf = (level: number, shadow: boolean) => {
    const k = level * 2 + (shadow ? 1 : 0), leafy = level < 3;
    return materials[k] ??= new THREE.ShaderMaterial({
      uniforms, vertexShader: leafy ? leafyVertex : plainVertex, fragmentShader: leafy ? leafyFragment : plainFragment, side: leafy || shadow ? THREE.DoubleSide : THREE.FrontSide,
      defines: { LEVEL: level, ...(leafy && { TWIGS: 1 }), ...(leafy && cover && !shadow && { COVER: 1 }), ...(shadow && { SHADOW: 1 }) },
      ...(leafy && cover && !shadow && cutout),
      ...(shadow && { transparent: true, depthWrite: false, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp }),
    });
  };
  const add = (key: string, level: number, source: THREE.BufferGeometry) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setIndex(source.index);
    for (const [name, a] of Object.entries(source.attributes)) g.setAttribute(name, a);
    g.instanceCount = 0;
    const meshes = (shadows ? [false, true] : [false]).map((shadow) => {
      const m = new THREE.Mesh(g, materialOf(level, shadow));
      m.frustumCulled = false; m.visible = false; m.renderOrder = shadow ? 1 : 0;
      object.add(m);
      return m;
    });
    const batch: Batch = { level, g, meshes, rows: [] };
    batches.set(key, batch);
    return batch;
  };
  const fill = ({ g, meshes, rows }: Batch) => {
    const n = rows.length;
    let tree = g.attributes.aTree as THREE.InstancedBufferAttribute | undefined, ground = g.attributes.aGround as THREE.InstancedBufferAttribute;
    if (!tree || tree.count < n) {
      const room = Math.max(8, Math.ceil(n * 1.5));
      // three.js can't make a buffer longer, so let go of the old one with its geometry.
      if (tree) g.dispose();
      g.setAttribute("aTree", tree = new THREE.InstancedBufferAttribute(new Float32Array(room * 4), 4));
      g.setAttribute("aGround", ground = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3));
    }
    for (let i = 0; i < n; i++) { const r = rows[i]; tree.setXYZW(i, r.x, r.z, r.tall, r.seed); ground.setXYZ(i, r.y, r.east, r.south); }
    tree.needsUpdate = ground.needsUpdate = true;
    g.instanceCount = n;
    for (const m of meshes) m.visible = n > 0;
  };

  // Grow every shape before the first frame, with a rest after each, so the page never freezes.
  const rest = () => new Promise((go) => setTimeout(go, 0));
  for (const key of new Set(rows.map((r) => `${r.shape},${r.variant}`))) {
    const [shape, variant] = key.split(",").map(Number);
    for (const level of [0, 1, 2] as Level[]) { add(`${level},${key}`, level, growTree(shape, variant, level)); await rest(); }
  }
  for (const shape of new Set(rows.map((r) => r.shape))) add(`3,${shape}`, 3, plainTree(true, shape));
  const far = add("4", 4, plainTree(false, ROUND));
  far.rows = rows;
  fill(far);

  const at = new THREE.Vector3(Infinity), radii = [0, 0, 0, 0], aim = [0, 0, 0, 0];
  let first = true;
  return {
    object, uniforms,
    /** Call it before each frame, with the camera and the seconds since the last one. */
    follow(camera: THREE.Object3D, dt = 0) {
      const eye = camera.getWorldPosition(uniforms.uEye.value);
      object.worldToLocal(eye);
      if (!(at.distanceTo(eye) < STEP)) {
        at.copy(eye);
        const near: Row[] = [];
        for (const r of rows) { r.d = Math.hypot(r.x - at.x, r.y - at.y, r.z - at.z); if (r.d < reach[3] + STEP) near.push(r); }
        near.sort((a, b) => a.d - b.d);
        for (let i = 0; i < 4; i++) {
          // Leave room for the trees that come closer before the next list.
          aim[i] = Math.max(0, Math.min(reach[i], near.length > most[i] ? near[most[i]].d - STEP : Infinity));
          radii[i] = first ? aim[i] : Math.min(radii[i], aim[i]);
        }
        first = false;
        for (const b of batches.values()) if (b !== far) b.rows = [];
        for (const r of near) for (let level = 0; level < 4; level++) {
          if (r.d > aim[level] + STEP) continue;
          // Everything closer than this is already drawn in full by a finer step.
          if (level && r.d < radii[level - 1] * 0.78 - STEP) break;
          batches.get(level < 3 ? `${level},${r.shape},${r.variant}` : `3,${r.shape}`)!.rows.push(r);
        }
        for (const b of batches.values()) if (b !== far) fill(b);
      }
      for (let i = 0; i < 4; i++) radii[i] = Math.min(aim[i], radii[i] + dt * 50);
      uniforms.uRings.value.fromArray(radii);
    },
    dispose() {
      for (const b of batches.values()) b.g.dispose();
      for (const m of materials) m?.dispose();
      object.removeFromParent();
    },
  };
}
export type Grove = Awaited<ReturnType<typeof createGrove>>;
