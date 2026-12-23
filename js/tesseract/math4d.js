// Pure 4D maths for the tesseract. No rendering code in here, so it can be tested in Node.
//
// A vertex is a number 0..15. Bit a is set when the vertex sits at +1 on axis a (x, y, z, w).

export const X = 0
export const Y = 1
export const Z = 2
export const W = 3

/** 16 corners, each a [x, y, z, w] of ±1. */
export const VERTICES = Array.from({ length: 16 }, (_, i) =>
  [0, 1, 2, 3].map((axis) => ((i >> axis) & 1 ? 1 : -1)),
)

/** 32 edges, each running along one axis. */
export const EDGES = []
for (let axis = 0; axis < 4; axis++) {
  for (let i = 0; i < 16; i++) {
    if (!((i >> axis) & 1)) EDGES.push({ a: i, b: i | (1 << axis), axis })
  }
}

/** 24 square faces, corners in loop order. */
export const FACES = []
for (let p = 0; p < 4; p++) {
  for (let q = p + 1; q < 4; q++) {
    const P = 1 << p
    const Q = 1 << q
    for (let i = 0; i < 16; i++) {
      if (!(i & P) && !(i & Q)) FACES.push([i, i | P, i | P | Q, i | Q])
    }
  }
}

/** 8 cubic cells: every corner that shares one coordinate. */
export const CELLS = []
for (let axis = 0; axis < 4; axis++) {
  for (const sign of [1, -1]) {
    CELLS.push({
      axis,
      sign,
      vertices: VERTICES.flatMap((v, i) => (v[axis] === sign ? [i] : [])),
    })
  }
}

/** Matrices are flat, row-major, 16 numbers. */
export const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]

export function multiply(a, b) {
  const out = new Array(16)
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      let sum = 0
      for (let k = 0; k < 4; k++) sum += a[r * 4 + k] * b[k * 4 + c]
      out[r * 4 + c] = sum
    }
  }
  return out
}

/** Rotation in the plane spanned by axes i and j. */
export function rotation(i, j, angle) {
  const m = identity()
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  m[i * 4 + i] = c
  m[i * 4 + j] = -s
  m[j * 4 + i] = s
  m[j * 4 + j] = c
  return m
}

export function apply(m, v) {
  return [0, 1, 2, 3].map(
    (r) => m[r * 4] * v[0] + m[r * 4 + 1] * v[1] + m[r * 4 + 2] * v[2] + m[r * 4 + 3] * v[3],
  )
}

/** After a whole number of quarter turns every entry is 0 or ±1; rounding stops drift. */
export const snap = (m) => m.map((n) => Math.round(n) + 0)

/**
 * Perspective projection from 4D to 3D. The eye sits at `distance` on the w axis.
 * Scaled so that the near cube (w = 1) keeps a half-size of exactly 1.
 */
export function projectionScale(w, distance) {
  return (distance - 1) / (distance - w)
}

/**
 * The turn that carries a cell to the centre (w = -1, the small inner cube).
 * Returns null when it is already there.
 */
export function turnToCentre(matrix, cell) {
  const normal = [0, 0, 0, 0]
  normal[cell.axis] = cell.sign
  const now = apply(matrix, normal).map(Math.round)
  if (now[W] === -1) return null
  if (now[W] === 1) return { axis: X, angle: Math.PI }
  const axis = now.findIndex((n) => n !== 0)
  return { axis, angle: (-now[axis] * Math.PI) / 2 }
}
