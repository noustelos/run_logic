import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CELLS, EDGES, FACES, VERTICES, W, apply, identity, multiply, projectionScale, rotation, snap, turnToCentre,
} from '../js/tesseract/math4d.js'

const distance = (p, q) => Math.hypot(...p.map((n, i) => n - q[i]))

test('has the element counts of a tesseract', () => {
  assert.equal(VERTICES.length, 16)
  assert.equal(EDGES.length, 32)
  assert.equal(FACES.length, 24)
  assert.equal(CELLS.length, 8)
})

test('four edges meet at every corner and each edge has length 2', () => {
  for (let i = 0; i < 16; i++) {
    assert.equal(EDGES.filter((e) => e.a === i || e.b === i).length, 4)
  }
  for (const e of EDGES) assert.equal(distance(VERTICES[e.a], VERTICES[e.b]), 2)
})

test('every face is a closed loop of edges', () => {
  const edges = new Set(EDGES.map((e) => `${e.a}-${e.b}`))
  for (const f of FACES) {
    f.forEach((a, k) => {
      const b = f[(k + 1) % 4]
      assert.ok(edges.has(`${Math.min(a, b)}-${Math.max(a, b)}`))
    })
  }
})

test('each cell is a cube: 8 corners, 12 edges, 6 faces', () => {
  for (const { vertices } of CELLS) {
    const inside = new Set(vertices)
    assert.equal(inside.size, 8)
    assert.equal(EDGES.filter((e) => inside.has(e.a) && inside.has(e.b)).length, 12)
    assert.equal(FACES.filter((f) => f.every((v) => inside.has(v))).length, 6)
  }
})

test('4D rotation keeps every edge the same length', () => {
  const m = multiply(rotation(0, 3, 0.7), multiply(rotation(1, 3, 1.9), rotation(0, 2, -0.4)))
  for (const e of EDGES) {
    const length = distance(apply(m, VERTICES[e.a]), apply(m, VERTICES[e.b]))
    assert.ok(Math.abs(length - 2) < 1e-9)
  }
})

test('a quarter turn lands the tesseract back on itself', () => {
  const m = snap(rotation(1, 3, Math.PI / 2))
  const key = (v) => v.join()
  assert.deepEqual(VERTICES.map((v) => key(apply(m, v))).sort(), VERTICES.map(key).sort())
})

test('any cell can be brought to the centre from any resting pose', () => {
  let pose = identity()
  for (let step = 0; step < 24; step++) {
    for (const cell of CELLS) {
      const turn = turnToCentre(pose, cell)
      const after = turn ? snap(multiply(rotation(turn.axis, W, turn.angle), pose)) : pose
      for (const v of cell.vertices) assert.equal(apply(after, VERTICES[v])[W], -1)
    }
    pose = snap(multiply(rotation(step % 3, W, (step % 2 ? 1 : -1) * Math.PI / 2), pose))
  }
})

test('projection never reaches the eye, even mid-turn', () => {
  assert.equal(projectionScale(1, 2.7), 1)
  assert.ok(projectionScale(-1, 2.7) < 0.5)
  assert.ok(projectionScale(Math.SQRT2, 2.7) > 0 && projectionScale(Math.SQRT2, 2.7) < 1.5)
})
