import * as THREE from 'three'
import { expect, test } from 'vitest'
import { blooms, LOOKS, SHAPES, treeParts } from '../dist/index.js'

const triangles = parts => ['bark', 'leaves', 'flowers'].reduce((n, k) => n + (parts[k]?.index.count ?? 0) / 3, 0)

test.each(LOOKS.map(l => [l.id, l]))('%s stands on the ground at its height, with whole triangles', (_, look) => {
  let last = Infinity
  for (const detail of [0, 1, 2]) {
    const parts = treeParts(look, { height: 10, seed: 3, detail }), box = new THREE.Box3()
    for (const g of [parts.bark, parts.leaves, parts.flowers]) {
      if (!g?.index.count) continue
      const { position, normal, uv, color } = g.attributes
      for (const a of [position, normal, uv, color]) expect(a.array.every(Number.isFinite)).toBe(true)
      expect(Math.max(...g.index.array)).toBeLessThan(position.count)
      expect(Math.min(...color.array)).toBeGreaterThanOrEqual(0)
      g.computeBoundingBox()
      box.union(g.boundingBox)
    }
    expect(box.max.y).toBeGreaterThan(6.5)
    expect(box.max.y).toBeLessThan(12)
    expect(Math.abs(box.min.y)).toBeLessThan(look.id === 'scrub' ? 3 : 1)
    expect(triangles(parts)).toBeLessThan(last)
    last = triangles(parts)
  }
})
test('the same seed grows the same tree, and another seed another', () => {
  const at = seed => [...treeParts('Quercus agrifolia', { seed }).leaves.attributes.position.array]
  expect(at(5)).toEqual(at(5))
  expect(at(5)).not.toEqual(at(6))
})
test('only flowering trees flower', () => {
  for (const look of LOOKS) expect(!!treeParts(look, { bloom: 1 }).flowers, look.id).toBe(blooms(SHAPES.indexOf(look.shape)))
  expect(treeParts('Prunus Kanzan').flowers).toBeUndefined()
})

/** The span of a banyan's leaves and of its wood near the ground, in meters. */
function spans(options) {
  const { bark, leaves: leaf } = treeParts('Ficus microcarpa', { height: 15, seed: 5, ...options }), p = leaf.attributes.position, w = bark.attributes.position, x = [], low = []
  for (let i = 0; i < p.count; i++) x.push(p.getX(i))
  for (let i = 0; i < w.count; i++) if (w.getY(i) < 1) low.push(Math.hypot(w.getX(i), w.getZ(i)))
  return { wide: Math.max(...x) - Math.min(...x), middle: (Math.max(...x) + Math.min(...x)) / 2, props: Math.max(...low) }
}
test("a banyan's crown takes the width it is given, and leans without moving its foot", () => {
  const plain = spans({ width: 24, roots: 0 }), leaning = spans({ width: 24, roots: 0, lean: [4, 0] })
  expect(Math.abs(plain.wide - 24)).toBeLessThan(2.5)
  expect(leaning.middle - plain.middle).toBeGreaterThan(3)
  expect(Math.abs(leaning.props - plain.props)).toBeLessThan(1)
})
test('a banyan stands on its hanging roots only when asked to', () => {
  expect(spans({ roots: 1 }).props).toBeGreaterThan(spans({ roots: 0 }).props + 1)
})
test("a banyan's trunk faces outward", () => {
  const p = treeParts('Ficus microcarpa', { roots: 0 }).bark, at = p.attributes.position, n = p.attributes.normal, index = p.index.array
  let wrong = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(at, index[i + k])), face = b.clone().sub(a).cross(c.clone().sub(a))
    if (face.dot(new THREE.Vector3().fromBufferAttribute(n, index[i])) < 0) wrong++
  }
  expect(wrong / (index.length / 3)).toBeLessThan(0.02)
})
