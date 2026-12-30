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
