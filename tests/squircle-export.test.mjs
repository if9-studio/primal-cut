import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import JSZip from 'jszip'
import { Jimp } from 'jimp'

async function load(file) {
  const result = await build({ entryPoints: [file], bundle: true, platform: 'node', format: 'esm', write: false,
    packages: 'external' })
  // Resolve external packages from this test's location, not a data URL.
  const source = result.outputFiles[0].text.replaceAll('from "jszip"', `from "${import.meta.resolve('jszip')}"`)
    .replaceAll('from "buffer"', 'from "node:buffer"')
    .replaceAll('from "png2icons/lib/UZIP"', `from "${import.meta.resolve('png2icons/lib/UZIP.js')}"`)
  return import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
}
const { squirclePath } = await load('utils/squircle.ts')
const { sanitizeBaseName, uniqueFilename } = await load('utils/export-names.ts')
const { exportIcon } = await load('utils/icon-export.ts')

test('squircle corners clamp to bounds and join with continuous curvature', () => {
  for (const [width, height, radius] of [[1000, 1, 100], [1, 1000, 100], [100, 50, 1000], [100, 50, 0]]) {
    const commands = []
    const ctx = Object.fromEntries(['beginPath', 'moveTo', 'lineTo', 'bezierCurveTo', 'closePath']
      .map(name => [name, (...args) => commands.push([name, ...args])]))
    squirclePath(ctx, 10, 20, width, height, radius)
    for (const [, ...coords] of commands) for (let i = 0; i < coords.length; i += 2) {
      assert.ok(coords[i] >= 10 - 1e-9 && coords[i] <= 10 + width + 1e-9)
      assert.ok(coords[i + 1] >= 20 - 1e-9 && coords[i + 1] <= 20 + height + 1e-9)
    }
    const curves = commands.filter(([name]) => name === 'bezierCurveTo')
    for (let i = 0; i < curves.length; i += 2) {
      const a = curves[i].slice(1), b = curves[i + 1].slice(1)
      for (let d = 0; d < 2; d++) {
        assert.ok(Math.abs((a[4+d] - a[2+d]) - (b[d] - a[4+d])) < 1e-9)
        assert.ok(Math.abs((a[4+d] - 2*a[2+d] + a[d]) - (b[2+d] - 2*b[d] + a[4+d])) < 1e-9)
      }
    }
    assert.equal(commands.at(-1)[0], 'closePath')
  }
})

test('filenames are safe and collisions remain unique after sanitization', () => {
  assert.equal(sanitizeBaseName(' ../bad\\name\u0000. '), '..-bad-name-')
  assert.equal(sanitizeBaseName('...'), 'icon')
  assert.equal(sanitizeBaseName('CON'), '_CON')
  assert.ok(new TextEncoder().encode(sanitizeBaseName('图'.repeat(100))).length <= 180)
  const used = new Set()
  assert.deepEqual(['a/b.png', 'a:b.png', 'A-B.PNG', 'a-b (2).png'].map(n => uniqueFilename(n, used)),
    ['a-b.png', 'a-b (2).png', 'A-B (3).PNG', 'a-b (2) (2).png'])
})

test('both multi-size archives retain PNG alpha and contain unique entries', async () => {
  const png = await new Jimp({ width: 1, height: 1, color: 0xff000080 }).getBuffer('image/png')
  const operations = []
  globalThis.document = { createElement() { return {
    width: 0, height: 0,
    getContext: () => ({ drawImage() {}, beginPath() {}, moveTo() {}, lineTo() {}, bezierCurveTo() {}, closePath() {},
      fill() { operations.push(this.globalCompositeOperation) } }),
    toBlob: callback => callback(new Uint8Array(png)),
  } } }
  try {
    for (const preset of ['extension', 'macos']) {
      const archive = await exportIcon(new Uint8Array(png), { width: 1, height: 1 },
        { format: 'png-set', preset, rounded: true, padding: false }, new AbortController().signal)
      const zip = await JSZip.loadAsync(await archive.arrayBuffer())
      const names = Object.keys(zip.files)
      assert.equal(names.length, preset === 'extension' ? 4 : 7)
      assert.equal(new Set(names.map(n => n.toLowerCase())).size, names.length)
      for (const name of names) {
        const decoded = await Jimp.read(await zip.file(name).async('nodebuffer'))
        assert.equal(decoded.getPixelColor(0, 0) & 0xff, 0x80)
      }
    }
    assert.ok(operations.length > 0 && operations.every(op => op === 'destination-in'))
  } finally { delete globalThis.document }
})
