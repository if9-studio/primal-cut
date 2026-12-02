import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

async function load(file) {
  const result = await build({ entryPoints: [file], bundle: true, platform: 'node', format: 'esm', write: false })
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString('base64')}`)
}
const { validImageDimensions, readPngDimensions, MAX_IMAGE_PIXELS } = await load('utils/image-limits.ts')
const { renderIcon } = await load('utils/icon-canvas.ts')

function pngHeader(width, height) {
  const bytes = new Uint8Array(24)
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])
  const view = new DataView(bytes.buffer)
  view.setUint32(16, width)
  view.setUint32(20, height)
  return new Blob([bytes])
}

test('PNG dimensions are inspected before decoding', async () => {
  assert.deepEqual(await readPngDimensions(pngHeader(16385, 2)), { width: 16385, height: 2 })
  await assert.rejects(readPngDimensions(new Blob(['broken'])))
  const bad = new Uint8Array(await pngHeader(1, 1).arrayBuffer())
  bad[12] = 0
  await assert.rejects(readPngDimensions(new Blob([bad])))
})

test('dimension limits reject zero, oversize, and excessive area', () => {
  assert.equal(validImageDimensions(16000, 2000), true)
  assert.equal(16000 * 2000, MAX_IMAGE_PIXELS)
  for (const [w, h] of [[0, 1], [16385, 1], [16000, 2001], [1.5, 2], [NaN, 3]]) {
    assert.equal(validImageDimensions(w, h), false)
  }
})

test('canvas rejects unsafe dimensions and releases backing store on failure', async () => {
  let canvas
  globalThis.document = { createElement() { canvas = { width: 0, height: 0, getContext: () => null }; return canvas } }
  try {
    await assert.rejects(renderIcon({ width: 16385, height: 1 }, 16, 0, false), /dimensions/)
    assert.equal(canvas, undefined)
    await assert.rejects(renderIcon({ width: 1, height: 1 }, 16, 0, false), /context/)
    assert.equal(canvas.width, 0)
    assert.equal(canvas.height, 0)
  } finally { delete globalThis.document }
})

const { createImageDecoder } = await load('utils/image-decoder.ts')
const { downloadBlob } = await load('utils/file.ts')

test('oriented bitmap dimensions drive the rendered image bounds', async () => {
  const draws = []
  const canvases = []
  globalThis.document = { createElement() {
    const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: (...args) => draws.push(args) }),
      toBlob: callback => callback(new Blob(['png'])) }
    canvases.push(canvas)
    return canvas
  } }
  try {
    // Orientations 5–8 transpose the original 400×200 dimensions on decode.
    for (const orientation of [5, 6, 7, 8]) {
      const image = { width: 200, height: 400, orientation }
      await renderIcon(image, 100, 0, false)
      assert.deepEqual(draws.at(-1), [image, 25, 0, 50, 100])
      assert.equal(canvases.at(-1).width, 0)
      assert.equal(canvases.at(-1).height, 0)
    }
  } finally { delete globalThis.document }
})

test('rapid replacement and disposal close every superseded bitmap', async () => {
  const requests = []
  globalThis.createImageBitmap = (file, options) => new Promise(resolve => requests.push({ file, options, resolve }))
  const bitmap = () => ({ width: 2, height: 1, closed: 0, close() { this.closed++ } })
  try {
    const decoder = createImageDecoder()
    const first = decoder.decode(pngHeader(2, 1))
    while (requests.length < 1) await new Promise(resolve => setImmediate(resolve))
    const second = decoder.decode(pngHeader(2, 1))
    const old = bitmap()
    requests[0].resolve(old)
    assert.equal(await first, null)
    while (requests.length < 2) await new Promise(resolve => setImmediate(resolve))
    assert.equal(requests[1].options.imageOrientation, 'from-image')
    const current = bitmap()
    requests[1].resolve(current)
    assert.equal(await second, current)
    assert.equal(old.closed, 1)
    const third = decoder.decode(pngHeader(2, 1))
    while (requests.length < 3) await new Promise(resolve => setImmediate(resolve))
    assert.equal(current.closed, 1)
    decoder.dispose()
    const late = bitmap()
    requests[2].resolve(late)
    assert.equal(await third, null)
    assert.equal(late.closed, 1)
  } finally { delete globalThis.createImageBitmap }
})

test('decoder rejects SVG and oversized PNG before invoking the browser decoder', async () => {
  let calls = 0
  globalThis.createImageBitmap = () => { calls++; throw new Error('unexpected decode') }
  try {
    const decoder = createImageDecoder()
    for (const svg of [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="javascript:alert(1)"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.com/x"/></svg>',
    ]) await assert.rejects(decoder.decode(new Blob([svg], { type: 'image/png' })), /Invalid PNG/)
    await assert.rejects(decoder.decode(pngHeader(16000, 2001)), /dimensions/)
    assert.equal(calls, 0)
  } finally { delete globalThis.createImageBitmap }
})

test('decoder forces PNG media type and closes an oversized decoded bitmap', async () => {
  const bitmap = { width: 16000, height: 2001, closed: 0, close() { this.closed++ } }
  globalThis.createImageBitmap = async blob => {
    assert.equal(blob.type, 'image/png')
    return bitmap
  }
  try {
    const input = new Blob([await pngHeader(1, 1).arrayBuffer()], { type: 'image/svg+xml' })
    await assert.rejects(createImageDecoder().decode(input), /dimensions/)
    assert.equal(bitmap.closed, 1)
  } finally { delete globalThis.createImageBitmap }
})

test('canvas rejects zero and excessive output bounds before allocation', async () => {
  let allocations = 0
  globalThis.document = { createElement() { allocations++; throw new Error('unexpected allocation') } }
  try {
    for (const [inner, pad] of [[0, 0], [16, -1], [6000, 0], [16, 9000]]) {
      await assert.rejects(renderIcon({ width: 1, height: 1 }, inner, pad, true), /dimensions/)
    }
    assert.equal(allocations, 0)
  } finally { delete globalThis.document }
})

test('downloads revoke each object URL, including setup failures', async () => {
  const originalCreate = URL.createObjectURL, originalRevoke = URL.revokeObjectURL
  const revoked = []
  let count = 0
  URL.createObjectURL = () => `blob:${++count}`
  URL.revokeObjectURL = url => revoked.push(url)
  globalThis.document = { body: { appendChild() {} }, createElement() { return { click() {}, remove() {} } } }
  try {
    downloadBlob(new Blob(), 'one')
    downloadBlob(new Blob(), 'two')
    document.createElement = () => { throw new Error('failed') }
    assert.throws(() => downloadBlob(new Blob(), 'three'), /failed/)
    await new Promise(resolve => setTimeout(resolve, 10))
    assert.deepEqual(revoked, ['blob:1', 'blob:2', 'blob:3'])
  } finally {
    URL.createObjectURL = originalCreate
    URL.revokeObjectURL = originalRevoke
    delete globalThis.document
  }
})
