import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')
const PAGES = { en: 'index.html', el: 'el/index.html' }
const html = Object.fromEntries(Object.entries(PAGES).map(([lang, path]) => [lang, read(path)]))

for (const [lang, path] of Object.entries(PAGES)) {
  test(`${path}: ο κώδικας που δείχνει η σελίδα είναι αυτός που τρέχει`, () => {
    const source = read('js/tesseract/math4d.js')
    const shown = [...html[lang].matchAll(/<pre[^>]*><code>([\s\S]*?)<\/code><\/pre>/g)].map((m) =>
      m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
    assert.equal(shown.length, 3)
    for (const block of shown) assert.ok(source.includes(block), `δεν υπάρχει στο math4d.js:\n${block}`)
  })

  test(`${path}: κάθε τοπικό αρχείο και anchor υπάρχει`, () => {
    const base = new URL(path, root)
    const imports = Object.entries(JSON.parse(html[lang].match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports).flat()
    const refs = [...html[lang].matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).concat(imports)
    for (const ref of refs.filter((r) => !/^https?:/.test(r))) {
      if (ref.startsWith('#')) assert.ok(html[lang].includes(`id="${ref.slice(1)}"`), ref)
      else {
        const target = new URL(ref.split('?')[0], base)
        if (target.pathname.endsWith('/')) target.pathname += 'index.html'
        assert.ok(existsSync(target), ref)
      }
    }
  })

  test(`${path}: το link προς noustelos.gr υπάρχει σε header, κλείσιμο και footer`, () => {
    assert.equal(html[lang].split('href="https://noustelos.gr/"').length - 1, 3)
  })

  test(`${path}: δηλώνει σωστά τη γλώσσα και τις δύο εκδόσεις`, () => {
    assert.match(html[lang], new RegExp(`<html lang="${lang}">`))
    const own = lang === 'en' ? 'https://runlogic.dev/' : 'https://runlogic.dev/el/'
    assert.ok(html[lang].includes(`<link rel="canonical" href="${own}">`))
    for (const alternate of ['hreflang="en" href="https://runlogic.dev/"', 'hreflang="el" href="https://runlogic.dev/el/"']) {
      assert.ok(html[lang].includes(alternate), alternate)
    }
  })
}

test('η εικόνα κοινοποίησης υπάρχει και έχει τις διαστάσεις που δηλώνουν οι σελίδες', () => {
  const file = readFileSync(new URL('og.jpg', root))
  // Το ύψος και το πλάτος ενός JPEG βρίσκονται στο SOF segment.
  let at = 2
  while (![0xc0, 0xc1, 0xc2].includes(file[at + 1])) at += 2 + file.readUInt16BE(at + 2)
  const [height, width] = [file.readUInt16BE(at + 5), file.readUInt16BE(at + 7)]
  for (const page of Object.values(html)) {
    const meta = (name) => page.match(new RegExp(`<meta property="${name}" content="([^"]*)">`))?.[1]
    assert.equal(meta('og:image'), 'https://runlogic.dev/og.jpg')
    assert.equal(meta('og:image:width'), String(width))
    assert.equal(meta('og:image:height'), String(height))
    assert.ok(meta('og:image:alt'))
  }
})

test('οι δύο γλώσσες έχουν την ίδια δομή και τις ίδιες εκδόσεις αρχείων', () => {
  const skeleton = (page) => [...page.slice(page.indexOf('<main>')).matchAll(/<(\/?[a-z][a-z0-9]*)([^>]*)>/g)].map(([, tag, attributes]) =>
    [tag, ...[...attributes.matchAll(/\b(class|id|style)="([^"]*)"/g)].map((m) => m[0])].join(' '))
  assert.deepEqual(skeleton(html.el), skeleton(html.en))
  const versions = (page) => new Set([...page.matchAll(/\?v=(\d+)/g)].map((m) => m[1]))
  assert.equal(versions(html.en).size, 1)
  assert.deepEqual(versions(html.el), versions(html.en))
})

test('η σελίδα 404 δουλεύει σε κάθε βάθος και έχει την ίδια έκδοση CSS', () => {
  const page = read('404.html')
  for (const [, ref] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https?:/.test(ref)) continue
    if (ref.startsWith('#')) assert.ok(page.includes(`id="${ref.slice(1)}"`), ref)
    else {
      assert.ok(ref.startsWith('/'), `σχετικό path: ${ref}`)
      const file = ref.split('?')[0].slice(1)
      assert.ok(existsSync(new URL(file === '' || file.endsWith('/') ? `${file}index.html` : file, root)), ref)
    }
  }
  const css = /styles\.css\?v=\d+/
  assert.equal(page.match(css)[0], html.en.match(css)[0])
})

test('το robots.txt αφήνει τις μηχανές αναζήτησης να διαβάσουν όλο το site', () => {
  assert.equal(read('robots.txt'), 'User-agent: *\nAllow: /\n')
})

test('δεν έμεινε αμετάφραστο κείμενο στην ελληνική σελίδα', () => {
  const texts = (page) => page.slice(page.indexOf('<body>')).replace(/<pre[\s\S]*?<\/pre>/g, '')
    .split(/<[^>]+>/).map((t) => t.trim()).filter(Boolean)
  const same = new Set(['Run Logic', 'a', 'noustelos studio', 'project', '/&gt;'])
  const english = new Set(texts(html.en))
  assert.deepEqual(texts(html.el).filter((t) => english.has(t) && !same.has(t)), [])
})

test('τα αρχεία του CSS υπάρχουν', () => {
  for (const [, url] of read('css/styles.css').matchAll(/url\('([^']+)'\)/g)) {
    assert.ok(existsSync(new URL(url, new URL('css/', root))), url)
  }
})

test('η σελίδα λέει «λιγότερες από χίλιες γραμμές», άρα πρέπει να ισχύει', () => {
  const files = readdirSync(new URL('js/tesseract/', root)).map((f) => `js/tesseract/${f}`)
  const lines = [...files, 'js/main.js'].reduce((sum, f) => sum + read(f).split('\n').length, 0)
  assert.ok(lines < 1000, `${lines} γραμμές`)
})
