// From OpenCities, engine/detail.ts. Copyright (c) 2026 William Zhu and OpenCities contributors, MIT.
/** The plain tree: a few lumps on a trunk, for trees seen from far away. The leafy one in grow.ts fills the same outline. */
import * as THREE from "three";
import { BANYAN, BOTTLEBRUSH, CHERRY, COLUMN, CONE, EVERGREEN, formOf, JACARANDA, KANZAN, LAYERED, LIVEOAK, OLIVE, OPEN, OVAL, PALM, PARASOL, RED, ROUND, SLENDER, SPREADING, STRAWBERRY, UMBRELLA, WEEPING } from "./shapes.js";

const edgeOf = (v: THREE.Vector3, seed: number) => 1 + 0.16 * Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4 + seed * 2) + 0.1 * Math.sin(v.z * 7 + seed * 3);

/** The seven branches of a flowering cherry: the way each goes, how far it leans, its length and where it leaves the trunk. A Kanzan holds them higher. */
function cherryLimbs(shape: number) {
  const wide = shape === CHERRY;
  return Array.from({ length: 7 }, (_, i) => [i * 2.4, (wide ? 0.92 : 0.6) * [1, 0.72, 1.12, 0.4][i % 4], 0.68 * [1, 1.02, 0.86, 1.1][i % 4], wide ? 0.2 : 0.24]);
}

/**
 * How a flowering cherry branches. Three limbs leave the trunk at different heights, arch outward and fork in two, and a seventh branch goes on up.
 * Each is a line of points, bent a little, because nothing on a cherry grows straight. `ends` are in the order of cherryLimbs.
 */
export function cherryBoughs(shape: number, steps: number) {
  const [fork] = trunkOf(shape), V = THREE.Vector3;
  const ends = cherryLimbs(shape).map(([turn, lean, long, from]) => new V(Math.sin(lean) * long * 0.98 * Math.cos(turn), from + Math.cos(lean) * long * 0.98, -Math.sin(lean) * long * 0.98 * Math.sin(turn)));
  /** Rises first and levels out later, and leans to one side on the way. */
  const bend = (a: THREE.Vector3, b: THREE.Vector3, up: number, aside: number) => {
    const way = b.clone().sub(a), side = new V(-way.z, 0, way.x).normalize();
    const at = (t: number, lift: number, off: number) => a.clone().addScaledVector(way, t).addScaledVector(side, off).setY(a.y + way.y * t + lift);
    return new THREE.CatmullRomCurve3([a, at(0.3, up, aside), at(0.68, up * 0.8, -aside * 0.7), b]).getPoints(steps);
  };
  const limbs: THREE.Vector3[][] = [], branches: THREE.Vector3[][] = [];
  for (const [i, pair] of [[6, 1], [4, 2], [5, 0]].entries()) {
    const start = new V(0, fork - 0.035 * i, 0), middle = ends[pair[0]].clone().add(ends[pair[1]]).multiplyScalar(0.5);
    const joint = start.clone().lerp(middle, [0.5, 0.62, 0.42][i]).add(new V(0, 0.035, 0));
    limbs.push(bend(start, joint, 0.03, 0.022 * (i % 2 ? -1 : 1)));
    for (const [j, k] of pair.entries()) branches[k] = bend(joint, ends[k], 0.035 + 0.012 * (k % 3), 0.035 * (j ? -1 : 1));
  }
  branches[3] = bend(new V(0, fork, 0), ends[3], 0.01, 0.05);
  return { limbs, branches };
}

/** Each part of a crown: middle, radius, half its height, seed and how finely to draw it. */
export function crownOf(kind: number) {
  const shape = formOf(kind);
  if (shape === COLUMN) return [[0, 0.3, 0, 0.088, 0.23, 1], [0.012, 0.52, -0.01, 0.094, 0.26, 2], [-0.008, 0.76, 0.008, 0.066, 0.24, 3]];
  if (shape === SLENDER) return [[0, 0.83, 0, 0.11, 0.17, 1], [0.06, 0.68, 0.05, 0.14, 0.17, 2], [-0.08, 0.63, 0.04, 0.14, 0.17, 3], [0.01, 0.6, -0.09, 0.14, 0.17, 4], [0.09, 0.47, -0.02, 0.13, 0.14, 5], [-0.05, 0.45, 0.07, 0.14, 0.14, 6]];
  if (shape === SPREADING) return [[0, 0.8, 0, 0.25, 0.2, 1], [0.21, 0.66, 0.06, 0.19, 0.17, 2], [-0.17, 0.69, 0.14, 0.2, 0.17, 3], [0.03, 0.64, -0.22, 0.2, 0.17, 4], [-0.17, 0.57, -0.08, 0.17, 0.14, 5], [0.09, 0.56, 0.2, 0.17, 0.14, 6, 0]];
  if (shape === OVAL) return [[0, 0.75, 0, 0.19, 0.25, 1], [0.04, 0.6, 0.05, 0.22, 0.27, 2], [-0.05, 0.54, -0.03, 0.23, 0.26, 3], [0.03, 0.38, -0.06, 0.22, 0.18, 4], [-0.02, 0.35, 0.07, 0.21, 0.17, 5]];
  if (shape === LAYERED || shape === JACARANDA) return [[0.02, 0.9, 0, 0.24, 0.09, 1], [0.25, 0.77, 0.04, 0.23, 0.085, 2], [-0.23, 0.79, 0.09, 0.24, 0.085, 3], [0.04, 0.73, -0.26, 0.23, 0.08, 4], [-0.04, 0.67, 0.24, 0.22, 0.08, 5]];
  if (shape === OPEN) return [[0.01, 0.91, 0, 0.13, 0.09, 1], [0.19, 0.76, -0.05, 0.14, 0.09, 2], [-0.12, 0.77, -0.16, 0.13, 0.08, 3], [-0.1, 0.72, 0.17, 0.14, 0.09, 4], [0.13, 0.64, 0.18, 0.11, 0.07, 5]];
  if (shape === RED) return [[0, 0.75, 0, 0.23, 0.24, 1], [0.16, 0.58, 0.07, 0.2, 0.2, 2], [-0.15, 0.6, 0.1, 0.21, 0.2, 3], [0.01, 0.56, -0.17, 0.21, 0.2, 4], [0, 0.42, 0.04, 0.21, 0.17, 5]];
  if (shape === EVERGREEN) return [[0, 0.73, 0, 0.25, 0.26, 1], [0.15, 0.55, 0.07, 0.21, 0.26, 2], [-0.15, 0.56, 0.08, 0.21, 0.26, 3], [0.02, 0.53, -0.16, 0.21, 0.26, 4], [0.01, 0.39, 0.03, 0.24, 0.17, 5]];
  if (shape === OLIVE) return [[0.03, 0.83, 0.01, 0.18, 0.16, 1], [0.21, 0.66, 0.06, 0.17, 0.15, 2], [-0.19, 0.7, 0.1, 0.18, 0.15, 3], [0.03, 0.65, -0.21, 0.18, 0.15, 4], [-0.13, 0.52, -0.1, 0.16, 0.13, 5], [0.07, 0.53, 0.21, 0.16, 0.13, 6, 0]];
  if (shape === BOTTLEBRUSH) return [[0, 0.77, 0, 0.23, 0.22, 1], [0.2, 0.61, 0.07, 0.2, 0.2, 2], [-0.18, 0.62, 0.13, 0.2, 0.2, 3], [0.03, 0.58, -0.21, 0.2, 0.2, 4], [-0.02, 0.44, 0.04, 0.22, 0.16, 5]];
  if (shape === WEEPING) return [[0, 0.81, 0, 0.22, 0.18, 1], [0.2, 0.58, 0.03, 0.13, 0.29, 2], [0.03, 0.53, 0.21, 0.13, 0.28, 3], [-0.19, 0.59, 0.08, 0.13, 0.3, 4], [-0.09, 0.52, -0.19, 0.13, 0.28, 5], [0.11, 0.56, -0.18, 0.12, 0.27, 6]];
  if (shape === STRAWBERRY) return [[0.01, 0.79, 0, 0.22, 0.2, 1], [0.19, 0.67, 0.07, 0.18, 0.17, 2], [-0.18, 0.69, 0.1, 0.18, 0.17, 3], [0.02, 0.66, -0.2, 0.18, 0.17, 4], [0.02, 0.57, 0.13, 0.17, 0.13, 5]];
  if (shape === CHERRY || shape === KANZAN) {
    const wide = shape === CHERRY;
    return cherryLimbs(shape).flatMap(([turn, lean, long, from], i) => [[0.98, 0, 0, 1], [0.74, 0.36, 0.035, 1], [0.68, -0.4, 0, 0.85]].map(([far, side, lift, size]) => {
      const out = Math.sin(lean) * long * far;
      return [out * Math.cos(turn + side), from + Math.cos(lean) * long * far + lift, -out * Math.sin(turn + side), size * (wide ? 0.155 : 0.145), size * (wide ? 0.072 : 0.1), i + 9 * far, 0];
    }));
  }
  if (shape >= UMBRELLA) {
    // A cap and six lower lobes. Give every other lobe fewer corners to leave room for the limbs.
    const [reach, wide, y, high, cap] = shape === UMBRELLA ? [0.48, 0.39, 0.746, 0.16, 0.21]
      : shape === PARASOL ? [0.19, 0.17, 0.851, 0.091, 0.12]
      : shape === BANYAN ? [0.32, 0.34, 0.576, 0.31, 0.33] : [0.43, 0.36, 0.495, 0.24, 0.31];
    const parts = [[0, 1 - cap, 0, wide * 1.26, cap, 1]];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.07 * Math.sin(i * 4);
      parts.push([Math.cos(a) * reach, y + Math.sin(i * 2) * high * 0.1, Math.sin(a) * reach, wide, high, i + 2, i % 2]);
    }
    return parts;
  }
  return [[0, 0.74, 0, 0.25, 1], [0.17, 0.58, 0.06, 0.21, 2], [-0.15, 0.6, 0.11, 0.21, 3], [0.02, 0.56, -0.18, 0.2, 4], [-0.08, 0.46, -0.04, 0.2, 5], [0.08, 0.47, 0.17, 0.17, 6]].map(([x, y, z, r, k]) => [x, y, z, r, r * 0.92, k]);
}

/** Height of the fork and radius of the trunk at its foot. */
export function trunkOf(kind: number) {
  const shape = formOf(kind);
  if (shape === CHERRY) return [0.25, 0.034];
  if (shape === KANZAN) return [0.29, 0.034];
  if (shape === EVERGREEN) return [0.23, 0.027];
  if (shape === OLIVE) return [0.22, 0.034];
  if (shape === BOTTLEBRUSH) return [0.26, 0.024];
  if (shape === WEEPING) return [0.36, 0.026];
  if (shape === STRAWBERRY) return [0.24, 0.031];
  if (shape === UMBRELLA) return [0.2, 0.043];
  if (shape === PARASOL) return [0.69, 0.023];
  if (shape === BANYAN) return [0.26, 0.061];
  if (shape === LIVEOAK) return [0.19, 0.052];
  if (shape === PALM) return [0.87, 0.019];
  if (shape === CONE) return [0.97, 0.02];
  if (shape === SLENDER) return [0.37, 0.015];
  if (shape === COLUMN) return [0.14, 0.016];
  if (shape === SPREADING) return [0.36, 0.03];
  if (shape === OVAL) return [0.24, 0.026];
  if (shape === LAYERED || shape === JACARANDA || shape === OPEN) return [0.39, 0.024];
  return [0.31, 0.028];
}

export function frondAt(i: number, k: number, side = 0) {
  const turn = i * 2.4, rise = [0.13, 0.05, -0.04][i % 3], [c, s] = [Math.cos(turn), Math.sin(turn)], out = [0, 0.1, 0.2, 0.27][k];
  const y = 0.87 + rise * (k / 1.5) - 0.024 * k * k - Math.abs(side) * 0.35;
  return [out * c - side * s, Math.min(1, y), out * s + side * c];
}

/** A ball pushed in and out, so a crown isn't round. */
function lump(detail: number, seed: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(edgeOf(v, seed));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

/** A tree one meter tall. `aLeaf` is 1 on leaves and 0 on the trunk. Normals point out of the whole crown, which lights it softly. A simple tree ends with a plain trunk, which only a headset draws, because there it stands close by. */
export function plainTree(fine: boolean, kind: number = ROUND) {
  const shape = formOf(kind);
  const position: number[] = [], normal: number[] = [], leaf: number[] = [], n = new THREE.Vector3();
  /** The middle of the crown, and how much its light changes from top to bottom. A narrow crown is lit from the side. */
  const [mid, tall] = shape === COLUMN ? [0.5, 0.2] : shape === PALM ? [0.7, 1.1] : [0.55, 1.1];
  const trunk = (foot: number, top: number, high: number) => add(new THREE.CylinderGeometry(top, foot, high, 5, 1, true).translate(0, high / 2, 0), 0);
  /** Branches that leave the trunk at `from`, each with the way it goes and how far it leans. */
  const branches = (from: number, long: number, ways: number[][]) => { for (const [turn, lean] of ways) add(new THREE.CylinderGeometry(0.006, 0.013, long, 4, 1, true).translate(0, long / 2, 0).rotateZ(-lean).rotateY(turn).translate(0, from, 0), 0); };
  const crown = (lumps: number[][]) => { for (const [x, y, z, wide, high, seed, detail = 1] of lumps) add(lump(detail, seed).scale(wide, high, wide).translate(x, y, z), 1); };
  const add = (g: THREE.BufferGeometry, isLeaf: number) => {
    const flat = g.index ? g.toNonIndexed() : g, p = flat.attributes.position, own = flat.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      position.push(p.getX(i), p.getY(i), p.getZ(i));
      n.set(p.getX(i), (p.getY(i) - mid) * tall, p.getZ(i)).normalize();
      if (isLeaf) n.multiplyScalar(0.65).add(new THREE.Vector3(own.getX(i), own.getY(i), own.getZ(i)).multiplyScalar(0.35)).normalize();
      // Pale trunks would turn black if their light came from below, as it does for the usual ones.
      else if (shape > CONE) n.set(own.getX(i), own.getY(i), own.getZ(i));
      normal.push(n.x, n.y, n.z);
      leaf.push(isLeaf);
    }
  };
  if (shape === CONE) {
    if (fine) trunk(0.02, 0.01, 0.65);
    // Join staggered tips instead of stacking skirts. A broad pine can then
    // round out in the middle without opening gaps between the tiers.
    const tiers = fine ? 6 : 2, sides = fine ? 5 : 4;
    const tips: number[] = [], outward: number[] = [], faces: number[] = [];
    for (let i = 0; i < tiers; i++) {
      const t = i / tiers, wide = (fine ? 0.18 : 0.209) * (1 - t) ** 0.93;
      for (let j = 0; j < sides; j++) {
        const a = (2 * j + i) * Math.PI / sides, k = i * sides + j, next = i * sides + (j + 1) % sides;
        const r = wide * (1 + 0.14 * Math.sin(4.7 * j + 8.9 * i));
        tips.push(r * Math.cos(a), 0.12 + 0.88 * t + 0.042 * Math.sin(k * 8.3), r * Math.sin(a));
        outward.push(Math.cos(a), 0.36, Math.sin(a));
        if (i + 1 < tiers) faces.push(k, k + sides, next, next, k + sides, next + sides);
        else faces.push(k, tiers * sides, next);
        if (fine && !i) faces.push(k, next, tiers * sides + 1);
      }
    }
    tips.push(0, 1, 0, 0, 0.105, 0);
    outward.push(0, 1, 0, 0, -1, 0);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(tips, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(outward, 3));
    g.setIndex(faces);
    add(g, 1);
  } else if (fine && shape === PALM) {
    trunk(0.019, 0.012, 0.87);
    // Each leaf arches out and hangs, folded along its middle. It is seen from both sides.
    const LEAVES = 18, WIDE = [0.014, 0.048, 0.042, 0.004];
    for (let i = 0; i < LEAVES; i++) {
      const corners: number[] = [], at = (k: number, side: number) => frondAt(i, k, side);
      for (let k = 0; k < 3; k++) for (const side of [-1, 1]) {
        const a = at(k, 0), b = at(k, side * WIDE[k]), d = at(k + 1, 0), e = at(k + 1, side * WIDE[k + 1]);
        for (const q of [a, b, d, b, e, d, a, d, b, b, d, e]) corners.push(...q);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3));
      g.computeVertexNormals();
      add(g, 1);
    }
  } else if (fine && shape === COLUMN) {
    trunk(0.016, 0.014, 0.14);
  } else if (fine && shape === SLENDER) {
    trunk(0.015, 0.006, 0.8);
  } else if (fine && shape === SPREADING) {
    trunk(0.03, 0.02, 0.56);
    branches(0.36, 0.34, [[0.4, 0.55], [2.5, 0.6], [4.5, 0.5]]);
  } else if (fine && shape === OVAL) {
    trunk(0.026, 0.02, 0.3);
  } else if (fine && (shape === LAYERED || shape === JACARANDA)) {
    trunk(0.024, 0.008, 0.86);
    branches(0.34, 0.48, [[-0.15, 0.57], [-2.75, 0.52], [1.43, 0.64], [-1.72, 0.69]]);
  } else if (fine && shape === OPEN) {
    trunk(0.024, 0.01, 0.84);
    branches(0.4, 0.4, [[0.26, 0.5], [2.21, 0.5], [-2.1, 0.55], [-0.96, 0.71]]);
  } else if (fine && shape === EVERGREEN) {
    trunk(0.027, 0.02, 0.3);
  } else if (fine && shape === BOTTLEBRUSH) {
    trunk(0.024, 0.016, 0.36);
  } else if (fine && shape === WEEPING) {
    trunk(0.026, 0.012, 0.7);
  } else if (fine && (shape === OLIVE || shape === STRAWBERRY)) {
    // Several limbs show below the crown.
    trunk(trunkOf(shape)[1], 0.02, 0.26);
    branches(0.22, 0.4, [[0.3, 0.42], [2.6, 0.4], [4.5, 0.42]]);
  } else if (fine && shape === RED) {
    trunk(0.026, 0.018, 0.34);
  } else if (fine && (shape === CHERRY || shape === KANZAN)) {
    // A short trunk, long branches that show, and thin sprays along them.
    const [fork, r] = trunkOf(shape);
    trunk(r, 0.022, fork);
    // From the air the forks show, but not the bends.
    const { limbs, branches } = cherryBoughs(shape, 1), up = new THREE.Vector3(0, 1, 0);
    for (const [paths, foot, tip] of [[limbs, 0.019, 0.013], [branches, 0.012, 0.004]] as const) for (const [a, b] of paths) {
      const way = b.clone().sub(a), long = way.length();
      add(new THREE.CylinderGeometry(tip, foot, long, 3, 1, true).translate(0, long / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, way.normalize())).translate(a.x, a.y, a.z), 0);
    }
    crown(crownOf(shape));
  } else if (fine && shape >= UMBRELLA && shape < CHERRY) {
    const [fork, r] = trunkOf(shape), parts = crownOf(shape);
    const limb = (a: THREE.Vector3, b: THREE.Vector3, foot: number, top: number) => {
      const way = b.clone().sub(a), g = new THREE.CylinderGeometry(top, foot, way.length(), 4, 1, true);
      g.translate(0, way.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()));
      add(g.translate(a.x, a.y, a.z), 0);
    };
    trunk(r, r * 0.73, fork);
    for (const [x, y, z, , , k] of parts.slice(1)) {
      const start = new THREE.Vector3(0, fork - 0.015 * (k % 3), 0), end = new THREE.Vector3(x, y, z);
      if (shape === LIVEOAK) {
        const elbow = new THREE.Vector3(x * 0.79, fork + 0.06, z * 0.79);
        limb(start, elbow, r * 0.58, r * 0.38);
        limb(elbow, end, r * 0.38, 0.008);
      } else {
        limb(start, end, r * 0.55, 0.007);
        if (shape === BANYAN) {
          const root = start.lerp(end, 0.5 + (k % 3) * 0.19);
          limb(new THREE.Vector3(root.x, 0, root.z), root, 0.011, 0.007);
        }
      }
    }
    crown(parts);
  } else if (fine) {
    add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 5, 1, true).translate(0, 0.22, 0), 0);
  } else add(lump(1, 2).scale(0.33, 0.37, 0.33).translate(0, 0.62, 0), 1);
  if (fine && shape !== PALM && shape !== CONE && (shape < UMBRELLA || shape > KANZAN)) crown(crownOf(shape));
  if (!fine) add(new THREE.CylinderGeometry(0.014, 0.028, 0.45, 3, 1, true).translate(0, 0.22, 0), 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute("aLeaf", new THREE.Float32BufferAttribute(leaf, 1));
  return g;
}

/** How many corners of a tree are leaves. */
export const leavesOf = (g: THREE.BufferGeometry) => (g.attributes.aLeaf.array as Float32Array).reduce((n, leaf) => n + leaf, 0);
