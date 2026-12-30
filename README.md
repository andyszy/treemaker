# treemaker: 3D trees for the web

An open-source TypeScript library that grows trees for [three.js](https://threejs.org/).
Make one tree with ordinary materials, or plant thousands that stay fast.
Ask for a plant by name: 183 plants share 26 looks.

[Grow a tree](#grow-a-tree) · [Plant thousands](#plant-thousands) · [Find a plant](#find-a-plant) · [Credits](CREDITS.md)

[![A palm, a live oak, a pink cherry, a pine, a jacaranda and a cypress](maker/public/trees.png)](https://tactile.earth/trees/)

[Try Tree Maker](https://tactile.earth/trees/) to grow a tree in the browser and
download a GLB model or a transparent PNG.

## Grow a tree

Clone this repository and run `npm ci` and `npm run build`. Serve `pictures/` from your site.

```js
import { createTree, loadPictures } from './dist/index.js'

const pictures = await loadPictures({ base: '/pictures/' })
const tree = createTree('Quercus agrifolia', pictures, { height: 13, seed: 4 })
tree.position.set(10, 0, 5)
scene.add(tree)
```

The tree is a `THREE.Group` with standard materials, so your lights, shadows and fog
work, and `GLTFExporter` can save it. Call `tree.dispose()` when you no longer need it.

| Option | What it does |
| --- | --- |
| `height` | Meters from the ground to the top. The default is 10 |
| `seed` | Another number grows another tree |
| `width` | Meters across the crown. Without it, the crown keeps the shape its species has |
| `lean` | How far the crown leans away from the foot along x and z, in meters, such as `[-3, 3]` |
| `roots` | How many of a banyan's hanging roots reach the ground, from 0 to 1 |
| `detail` | 0 has every leaf. 1 and 2 have fewer |
| `bloom` | 0 to 1: how much of a cherry, jacaranda or ipê is in flower |

`treeParts` returns the same tree as plain geometry. It needs no pictures and no browser.

## Plant thousands

```js
import { createGrove, loadPictures } from './dist/index.js'

const pictures = await loadPictures({ base: '/pictures/', small: isPhone })
const grove = await createGrove(
  [{ plant: 'Pinus pinea', x: 0, z: 0, height: 17 }, { plant: 'Phoenix canariensis', x: 9, z: 4, height: 12, seed: 2 }],
  { pictures, small: isPhone, shadows: true, cover: true },
)
scene.add(grove.object)

// In your loop, after moving the camera:
grove.uniforms.uWind.value += dt
grove.follow(camera, dt)
```

Trees near the camera have every leaf, and farther ones get simpler step by step.
`cover` needs a renderer with `antialias: true`, and `shadows` one with `stencil: true`.
A grove has its own light: set the sun with `uSun`, `uBeam` and `uShade`, and
flowers, snow, clouds and night with `uBloom`, `uSnow`, `uStorm` and `uDark`.
It ignores three.js lights and fog.

## Find a plant

```js
import { plantBy, plantOf } from './dist/index.js'

plantOf("Prunus serrulata 'Kwanzan'")  // the Kanzan cherry
plantOf('Patanus acerifolia')          // the London plane, spelling mistake and all
plantBy('olea')                        // the olive, by its id
```

`plantOf` reads names the way city tree lists write them and returns `null` for a plant
it doesn't know. `createTree` and `createGrove` draw such a plant as a round tree.
[catalog.json](https://tactile.earth/trees/catalog.json) lists every plant and look.

## Limits

- Related plants often share a look, so these are illustrations, not botanical models.
- Heights in the catalog are guesses.
- A GLB has no wind, and its light can differ a little from the Tree Maker's.

## Development

```sh
npm ci
npm test                # build and test
npm run maker           # build the Tree Maker in maker/dist
npm run preview         # build it, then try it in Chromium and save pictures in .pictures
node scripts/plants.mjs ../opencities   # copy the newest catalog from OpenCities
```

The catalog is OpenCities': one file per plant in `plants/`, and `stand-ins.json` for plants
that borrow a look. Change a plant there first, then copy it here. The shapes in `src/grow.ts`,
`src/crowns.ts` and `src/shaders.ts` are adapted from its engine, and changes there have to be
carried over by hand.

Code: [MIT](LICENSE). The scans of leaves and bark: CC0. See [CREDITS.md](CREDITS.md).
