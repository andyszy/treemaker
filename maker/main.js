import { blooms, createTree, loadPictures, LOOKS, looksFor, plantOf, SHAPES, STAND_INS } from '../dist/index.js'
import { photographer, sizeOf, small, stage } from './stage.js'

const $ = id => document.getElementById(id)
const [plant, height, tall, bloom, flowers, search, looks, about, png, glb] =
  ['plant', 'height', 'tall', 'bloom', 'flowers', 'search', 'looks', 'about', 'png', 'glb'].map($)
const alert = document.querySelector('[role=alert]')
const flat = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// Each look with its plants, and every name that finds them.
const cards = LOOKS.map(look => {
  const plants = looksFor(look).map(p => ({
    ...p, words: flat([p.name, p.scientific, ...(p.alsoCalled ?? []), ...(STAND_INS[p.id] ?? [])].join('\n')),
  }))
  return { look, plants, words: flat(look.label), flowering: blooms(SHAPES.indexOf(look.shape)) }
})
let card = cards[0], chosen, seed = 1, wood = false, view, camera

const nameOf = () => chosen?.name ?? card.look.label
const options = () => ({ height: +height.value, seed, bloom: card.flowering ? +bloom.value : 0 })

/** Two thousand trees around a clearing, never two in one spot. */
function woodland() {
  const h = +height.value, gap = Math.max(1.6, sizeOf(card.look, { height: h }).wide * 0.62), spots = []
  for (let i = 1; spots.length < 2000; i++) {
    const a = i * 2.39996, r = gap * Math.sqrt(i + 14) * 0.62, n = Math.sin(i * 127.1) * 43758.5, f = n - Math.floor(n)
    spots.push({ plant: card.look, x: Math.cos(a) * r + (f - 0.5) * gap * 0.6, z: Math.sin(a) * r + (((f * 57) % 1) - 0.5) * gap * 0.6, height: h * (0.7 + 0.45 * ((f * 13) % 1)), seed: i + seed })
  }
  return { spots, reach: gap * Math.sqrt(2014) * 0.62 }
}

async function grow(look = true) {
  const { height: h, bloom: b } = options()
  tall.value = `${h} m · ${Math.round(h * 3.281)} ft`
  flowers.hidden = !card.flowering
  if (!view) return
  const { spots, reach } = wood ? woodland() : { spots: [{ plant: card.look, x: 0, z: 0, height: h, seed }] }
  await view.plant(spots, b, look && { ...sizeOf(card.look, options()), wood, reach })
  png.disabled = glb.disabled = false
}

function describe() {
  const lines = []
  if (chosen) lines.push(`${chosen.name}, ${chosen.scientific}.`)
  const others = card.plants.filter(p => p.id !== chosen?.id).length
  if (others) lines.push(`${chosen ? 'It shares' : 'Shared by'} ${chosen ? `this look with ${others} other ${others === 1 ? 'plant' : 'plants'}` : `${others} plants`} in the catalog.`)
  about.textContent = lines.join(' ')
}

function select(next, id, { keep = false } = {}) {
  card = next
  chosen = card.plants.find(p => p.id === id)
  plant.replaceChildren(...(card.plants.length ? card.plants : [{ id: '', name: card.look.label }]).map(p => new Option(p.name, p.id)))
  if (!chosen && card.plants.length) chosen = card.plants.find(p => p.id === card.look.plant) ?? card.plants.find(p => flat(p.name) === card.words) ?? card.plants[0]
  plant.value = chosen?.id ?? ''
  if (!keep) height.value = card.look.height
  const box = looks.querySelector(`input[value="${card.look.id}"]`)
  if (box) box.checked = true
  history.replaceState(null, '', `#${id ?? card.look.id}`)
  describe()
  return grow()
}

function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1))
  const look = cards.find(c => c.look.id === id), owner = cards.find(c => c.plants.some(p => p.id === id))
  return look ? [look] : owner ? [owner, id] : [cards[0]]
}

/** The plant that a search meant within one look: the first whose name starts with the words, or else the first that has them. */
function best(c, words) {
  return (c.plants.find(p => flat(p.name).startsWith(words)) ?? c.plants.find(p => p.words.includes(words)))?.id
}
function filter() {
  const words = flat(search.value.trim())
  // A misspelled or longer name, such as "Patanus" or "Acer rubrum 'October Glory'", still finds its nearest plant.
  const meant = words && !cards.some(c => c.words.includes(words) || best(c, words)) ? plantOf(search.value)?.id : undefined
  let shown = 0
  for (const [i, box] of [...looks.children].entries()) {
    const c = cards[i], hit = !words || c.words.includes(words) || (meant ? c.plants.some(p => p.id === meant) : best(c, words))
    box.hidden = !hit
    if (hit) shown++
    const p = words && c.plants.find(p => p.id === (meant ?? best(c, words)))
    box.dataset.plant = p ? p.id : ''
    box.querySelector('b').textContent = p ? p.name : c.look.label
  }
  $('empty').hidden = shown > 0
}

for (const c of cards) {
  const label = document.createElement('label'), input = document.createElement('input'), body = document.createElement('span'), picture = document.createElement('canvas'), name = document.createElement('b')
  Object.assign(input, { type: 'radio', name: 'look', value: c.look.id })
  picture.width = picture.height = 1
  name.textContent = c.look.label
  body.append(picture, name)
  label.append(input, body)
  input.onchange = () => select(c, label.dataset.plant || undefined)
  // A second plant of the same look is already checked, so a change never comes.
  label.onclick = e => { if (e.target !== input && input.checked && label.dataset.plant) select(c, label.dataset.plant) }
  looks.append(label)
}
$('count').textContent = `${cards.reduce((n, c) => n + c.plants.length, 0)} plants, ${cards.length} looks`
search.oninput = filter
plant.onchange = () => { chosen = card.plants.find(p => p.id === plant.value); history.replaceState(null, '', `#${plant.value}`); describe() }
height.oninput = () => grow()
bloom.oninput = () => view?.bloom(+bloom.value)
$('another').onclick = () => { seed++; grow(false) }
for (const button of $('amount').children) button.onclick = () => {
  wood = button.value === 'wood'
  for (const b of $('amount').children) b.setAttribute('aria-pressed', b === button)
  grow()
}
addEventListener('hashchange', () => { select(...fromHash()); scrollTo({ top: 0, behavior: 'smooth' }) })

function save(blob, kind) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${flat(nameOf()).replace(/[^a-z0-9]+/g, '-')}-tree.${kind}`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 9000)
}
async function busy(button, work) {
  button.disabled = true
  alert.textContent = ''
  try { await work() } catch (error) { console.error(error); alert.textContent = 'Could not save this tree. Try again.' }
  button.disabled = false
}

select(...fromHash())
try {
  // The large pictures here, because people look at one tree from close by.
  const pictures = await loadPictures({ base: './pictures/', small })
  view = stage($('view'), pictures)
  await grow()
  const photo = photographer(pictures)
  png.onclick = () => busy(png, async () => {
    const { high, wide } = sizeOf(card.look, options()), long = 2000, scale = long / Math.max(high, wide)
    const { position } = view.camera
    const picture = await photo(card.look, options(), Math.round(wide * scale), Math.round(high * scale), [position.x, 0, position.z])
    save(await new Promise(done => picture.toBlob(done, 'image/png')), 'png')
  })
  glb.onclick = () => busy(glb, async () => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
    const tree = createTree(card.look, pictures, options())
    tree.name = nameOf()
    const file = await new GLTFExporter().parseAsync(tree, { binary: true })
    tree.dispose()
    save(new Blob([file], { type: 'model/gltf-binary' }), 'glb')
  })
  window.photo = photo
  // The small pictures come one at a time, after the tree that people look at.
  for (const [i, c] of cards.entries()) {
    const picture = await photo(c.look, { height: c.look.height, seed: 1, bloom: 1 }, 220)
    looks.children[i].querySelector('canvas').replaceWith(picture)
    await new Promise(go => setTimeout(go, 0))
  }
  document.body.dataset.ready = 'yes'
} catch (error) {
  console.error(error)
  alert.textContent = 'This page needs WebGL 2, and your browser could not start it.'
}
