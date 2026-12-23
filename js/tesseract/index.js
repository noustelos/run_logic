// Puts a metal tesseract inside an element. The element needs a size.
import { EDGES, VERTICES, projectionScale } from './math4d.js'

/** The same tesseract as plain lines, for browsers without WebGL. */
function lineDrawing() {
  const flat = VERTICES.map(([x, y, z, w]) => {
    const s = projectionScale(w, 2.7) * 9
    return [16 + (x * 0.88 + z * 0.42) * s, 16 - (y * 0.94 + z * 0.3 - x * 0.16) * s].map((n) => n.toFixed(2))
  })
  const path = EDGES.map(({ a, b }) => `M${flat[a]}L${flat[b]}`).join('')
  return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="0.35" aria-hidden="true"><path d="${path}"/></svg>`
}

/**
 * Options
 *   cell      0..7 brings that cell to the centre and heats it; null lets it turn by itself
 *   tints     8 CSS colours, one per cell
 *   autoTurn  keep turning while no cell is picked
 *   zoom      1 fits the widest pose inside the element; larger crops in
 *   dim       low studio light, for a darker mood
 *
 * Returns { setCell(index) }.
 */
export function mountTesseract(host, { cell = null, tints, autoTurn = true, zoom = 1, dim = false } = {}) {
  const canvas = document.createElement('canvas')
  host.append(canvas)

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let current = cell
  let engine = null

  async function start() {
    try {
      const { createTesseract } = await import('./engine.js')
      engine?.dispose()
      engine = createTesseract(canvas, { tints, autoTurn, zoom, dim, still: motion.matches })
      engine.setCell(current)
      host.dataset.state = 'ready'
    } catch (error) {
      console.warn('Tesseract: WebGL is unavailable, showing the line drawing.', error)
      host.innerHTML = lineDrawing()
      host.dataset.state = 'failed'
    }
  }

  // Load Three.js and compile shaders only when the canvas is close to the viewport.
  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    nearby.disconnect()
    start()
    motion.addEventListener('change', start)
  }, { rootMargin: '500px' })
  nearby.observe(canvas)

  return {
    setCell(index) {
      current = index
      engine?.setCell(index)
    },
  }
}
