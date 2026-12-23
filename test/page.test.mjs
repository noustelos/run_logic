import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const html = read('index.html')

test('the code shown on the page is the code that runs', () => {
  const source = read('js/tesseract/math4d.js')
  const shown = [...html.matchAll(/<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) =>
    m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
  assert.equal(shown.length, 3)
  for (const block of shown) assert.ok(source.includes(block), `not in math4d.js:\n${block}`)
})

test('every local file and anchor the page points to exists', () => {
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).filter((r) => !/^https?:/.test(r))
  for (const ref of refs) {
    if (ref.startsWith('#')) assert.ok(html.includes(`id="${ref.slice(1)}"`), ref)
    else assert.ok(existsSync(new URL(ref.split('?')[0], root)), ref)
  }
  for (const [, url] of read('css/styles.css').matchAll(/url\('([^']+)'\)/g)) {
    assert.ok(existsSync(new URL(url, new URL('css/', root))), url)
  }
})

test('the link to noustelos.gr is in the header, the closing section and the footer', () => {
  assert.equal(html.split('href="https://noustelos.gr/"').length - 1, 3)
})

test('the page says "under a thousand lines", so it has to be true', () => {
  const files = readdirSync(new URL('js/tesseract/', root)).map((f) => `js/tesseract/${f}`)
  const lines = [...files, 'js/main.js'].reduce((sum, f) => sum + read(f).split('\n').length, 0)
  assert.ok(lines < 1000, `${lines} lines`)
})
