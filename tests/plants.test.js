import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { LOOKS, looksFor, plantBy, plantOf, PLANTS, SHAPES, STAND_INS } from '../dist/index.js'
import { shapeOf } from '../dist/plants.js'

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'))

test('src/catalog.ts holds what plants/ and stand-ins.json say', () => {
  const files = readdirSync(new URL('../plants', import.meta.url)).map(f => read(`../plants/${f}`))
  expect(Object.fromEntries(PLANTS)).toEqual(Object.fromEntries(files.map(p => [p.id, p])))
  expect(STAND_INS).toEqual(read('../stand-ins.json'))
})
test('names from the tree lists of Washington, New York, Paris and Sydney give the shapes that OpenCities expects', () => {
  for (const [shape, names] of Object.entries(read('./tree-names.json'))) for (const name of names) expect(SHAPES[shapeOf(name)], name).toBe(shape)
})
test('a misspelled or longer name finds its nearest plant, and an unknown one finds none', () => {
  for (const [name, id] of [['Patanus acerifolia', 'platanus-x-hispanica'], ['Gingko biloba', 'ginkgo'], ["Prunus serrulata 'Kwanzan'", 'prunus-kanzan'], ['Prunus sargentii', 'prunus'], ['Koelreuteria paniculata', 'gleditsia']]) expect(plantOf(name)?.id, name).toBe(id)
  for (const name of ['Notaplant imaginaria', '', undefined, null]) expect(plantOf(name)).toBe(null)
})
test('each plant is in exactly one look, and each look starts with one of its own', () => {
  const all = LOOKS.flatMap(l => looksFor(l).map(p => p.id))
  expect(all.toSorted()).toEqual([...PLANTS.keys()].sort())
  for (const l of LOOKS) if (l.plant) expect(looksFor(l).map(p => p.id)).toContain(l.plant)
  expect(new Set(LOOKS.map(l => l.id)).size).toBe(LOOKS.length)
  // A link's id must not mean a look and some other plant.
  for (const l of LOOKS) if (plantBy(l.id)) expect(looksFor(l).map(p => p.id)).toContain(l.id)
})
