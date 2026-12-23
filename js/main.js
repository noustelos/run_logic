import { mountTesseract } from './tesseract/index.js'

mountTesseract(document.querySelector('.hero-object'), { dim: true })

// --- Eight cells -----------------------------------------------------------
const rows = [...document.querySelectorAll('.cells li')]
const stage = document.querySelector('.cells-object .tesseract')
let active = rows.findIndex((row) => row.hasAttribute('data-active'))

const cells = mountTesseract(stage, {
  cell: active,
  // The colours live in the HTML, next to each cell's name.
  tints: rows.map((row) => row.style.getPropertyValue('--tint').trim()),
})

function pick(index) {
  active = index
  rows.forEach((row, i) => {
    row.toggleAttribute('data-active', i === index)
    row.querySelector('button').setAttribute('aria-expanded', i === index)
    row.querySelector('.cell-text').inert = i !== index
  })
  const name = rows[index].querySelector('button').textContent.trim()
  // Το κείμενο βρίσκεται στο HTML, γιατί αλλάζει ανά γλώσσα.
  stage.setAttribute('aria-label', stage.dataset.label.replace('{name}', name))
  cells.setCell(index)
}

rows.forEach((row, i) => row.querySelector('button').addEventListener('click', () => pick(i)))
pick(active)

// --- Code tabs -------------------------------------------------------------
const tabs = [...document.querySelectorAll('[role="tab"]')]

function show(tab) {
  for (const t of tabs) {
    const selected = t === tab
    t.setAttribute('aria-selected', selected)
    t.tabIndex = selected ? 0 : -1
    document.getElementById(t.getAttribute('aria-controls')).hidden = !selected
  }
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => show(tab))
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = tabs[(i + step + tabs.length) % tabs.length]
    show(next)
    next.focus()
  })
})
show(tabs[0])
