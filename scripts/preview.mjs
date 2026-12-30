// Tries the built Tree Maker in Chromium and saves pictures in .pictures. With --card it also draws maker/public/trees.png.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const catalog = JSON.parse(await readFile('maker/dist/catalog.json', 'utf8'))
await mkdir('.pictures', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const errors = []
async function open(hash, viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true, /* Without wind the view is drawn once, which saves most of the time. */ reducedMotion: 'reduce' }), page = await context.newPage()
  page.on('pageerror', e => errors.push(e))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  // Serve the built files to this browser only.
  await context.route('http://localhost/**', route => {
    const file = new URL(route.request().url()).pathname
    return /^\/trees\/((assets|pictures)\/)?[\w.-]+$/.test(file) ? route.fulfill({ path: file.replace('/trees/', 'maker/dist/') }) : route.abort()
  })
  await page.goto(`http://localhost/trees/index.html#${hash}`)
  await page.waitForSelector('#png:not([disabled])', { timeout: 60000 })
  return page
}
const press = (page, selector) => page.evaluate(s => document.querySelector(s).click(), selector)
try {
  await Promise.all([
    (async () => {
      const page = await open('prunus-kanzan')
      assert.equal(await page.inputValue('#plant'), 'prunus-kanzan')
      assert.equal(await page.isVisible('#flowers'), true)
      assert.equal(await page.$$eval('#directory a', all => all.length), catalog.looks.flatMap(l => l.plants).length)
      for (const [words, found] of [['Patanus', 1], ['Kwanzan', 1], ['zzzz', 0]]) {
        await page.fill('#search', words)
        assert.equal(await page.$$eval('#looks label:not([hidden])', all => all.length), found, words)
      }
      await page.fill('#search', '')
      await page.waitForSelector('body[data-ready]', { timeout: 90000 })
      for (const [kind, magic] of [['png', [0x89, 0x50, 0x4e, 0x47]], ['glb', [0x67, 0x6c, 0x54, 0x46]]]) {
        const [file] = await Promise.all([page.waitForEvent('download'), press(page, `#${kind}`)])
        await file.saveAs(`.pictures/tree.${kind}`)
        assert.deepEqual([...(await readFile(`.pictures/tree.${kind}`)).subarray(0, 4)], magic, kind)
        assert.equal(file.suggestedFilename(), `kanzan-cherry-tree.${kind}`)
      }
      await page.screenshot({ path: '.pictures/page.png', fullPage: true })
      if (process.argv.includes('--card')) {
        const url = await page.evaluate(async looks => {
          const c = document.createElement('canvas'), brush = c.getContext('2d')
          c.width = 1200; c.height = 630
          brush.fillStyle = '#faf6ee'; brush.fillRect(0, 0, 1200, 630)
          for (const [{ height, tall, x, seed, ...look }] of looks.map(l => [l])) {
            const p = await window.photo(look, { height, seed, bloom: 1 }, 500, tall), data = p.getContext('2d').getImageData(0, 0, 500, tall).data
            let foot = tall
            while (foot-- && !data.subarray(foot * 2000, foot * 2000 + 2000).some((v, i) => i % 4 === 3 && v > 60));
            brush.drawImage(p, x - 250, 585 - foot)
          }
          return c.toDataURL()
        }, [
          { shape: 'palm', height: 14, tall: 510, x: 128, seed: 1 }, { shape: 'column', height: 15, tall: 500, x: 1142, seed: 1 }, { shape: 'jacaranda', height: 11, tall: 350, x: 965, seed: 1 },
          { shape: 'cone', form: 'pine', height: 22, tall: 540, x: 765, seed: 1 }, { shape: 'liveoak', height: 13, tall: 420, x: 355, seed: 1 }, { shape: 'kanzan', height: 7, tall: 310, x: 605, seed: 1 },
        ])
        await writeFile('maker/public/trees.png', Buffer.from(url.split(',')[1], 'base64'))
      }
    })(),
    (async () => {
      const page = await open('pine')
      await press(page, '#amount button[value=wood]')
      await page.waitForTimeout(5000)
      await page.locator('.sky').screenshot({ path: '.pictures/wood.png', timeout: 60000 })
    })(),
    (async () => {
      const page = await open('palm', { width: 380, height: 760 })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 380)
      await page.screenshot({ path: '.pictures/phone.png', timeout: 60000 })
    })(),
  ])
  assert.deepEqual(errors, [])
  console.log('The Tree Maker works. Pictures are in .pictures.')
} finally { await browser.close() }
