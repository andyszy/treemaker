// Adds the plants to the built page, for people and search engines without JavaScript, and writes catalog.json.
import { readFile, writeFile } from 'node:fs/promises'
import { LOOKS, looksFor } from '../dist/index.js'

const base = 'https://tactile.earth/trees/'
const looks = LOOKS.map(look => ({
  ...look, url: `${base}#${look.id}`,
  plants: looksFor(look).map(({ id, name, scientific, alsoCalled }) => ({ id, name, scientific, alsoCalled, url: `${base}#${id}` })),
}))
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const plants = looks.flatMap(l => l.plants).sort((a, b) => a.name.localeCompare(b.name, 'en'))
const list = plants.map(p => `<li><a href="#${p.id}">${escape(p.name)}</a></li>`).join('\n')
const file = 'maker/dist/index.html'
const html = await readFile(file, 'utf8')
await writeFile(file, html.replace('<ul id="directory"></ul>', `<ul id="directory">${list}</ul>`)
  .replace('Browse plants', `Browse ${plants.length} plants`).replace('Pick from 183 plants', `Pick from ${plants.length} plants`))
await writeFile('maker/dist/catalog.json', JSON.stringify({ looks }, null, 2) + '\n')
