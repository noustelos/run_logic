// Draws a machined-metal tesseract and turns it through the fourth dimension.
// 16 corner blocks, 32 beams and 24 smoked panels are rebuilt each frame from the 4D pose.
import {
  ACESFilmicToneMapping, AddEquation, BufferAttribute, BufferGeometry, Color, CustomBlending,
  DirectionalLight, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Matrix4, Mesh,
  MeshPhysicalMaterial, OneFactor, PCFShadowMap, PerspectiveCamera, PointLight, Quaternion,
  RoundedBoxGeometry, Scene, SrcAlphaFactor, Vector3, WebGLRenderer, ZeroFactor,
} from '../lib/three.min.js'
import { createFinishes, createStudio } from './finishes.js'
import {
  CELLS, EDGES, FACES, VERTICES, W, apply, identity, multiply, projectionScale, rotation, snap, turnToCentre,
} from './math4d.js'

const EYE = 2.7 // distance of the 4D eye: smaller means a stronger cube-in-cube effect
const BLOCK = 0.2 // half-size of a corner block on the near cube
const BEAM = 0.105 // half-thickness of a beam on the near cube
// Studio light. The dim setup cuts the lamps, which whiten whole faces, far more than the softboxes,
// which draw the thin lines along the edges. That keeps the shape readable in the dark.
const LIGHT = {
  full: { room: 0.95, key: 2.6, rim: 1.5, right: 26, left: 12 },
  dim: { room: 0.78, key: 0.8, rim: 0.7, right: 9, left: 5 },
}
const HOLD = 1.5 // seconds at rest between turns
const TURN = 3.4 // seconds for a quarter turn

const CORNER_STEPS = 4
const RING = (() => {
  // Rounded square, counter-clockwise: [x, y, normalX, normalY].
  const radius = 0.34
  const points = []
  for (let corner = 0; corner < 4; corner++) {
    const mid = Math.PI / 4 + (corner * Math.PI) / 2
    const cx = Math.sign(Math.cos(mid)) * (1 - radius)
    const cy = Math.sign(Math.sin(mid)) * (1 - radius)
    for (let s = 0; s <= CORNER_STEPS; s++) {
      const angle = (corner * Math.PI) / 2 + (s / CORNER_STEPS) * (Math.PI / 2)
      const nx = Math.cos(angle)
      const ny = Math.sin(angle)
      points.push([cx + nx * radius, cy + ny * radius, nx, ny])
    }
  }
  points.push(points[0])
  return points
})()

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const approach = (rate, dt) => 1 - Math.exp(-rate * dt)

function dynamicAttribute(count, size) {
  const attribute = new BufferAttribute(new Float32Array(count * size), size)
  attribute.setUsage(DynamicDrawUsage)
  return attribute
}

export function createTesseract(canvas, { tints = [], cell = null, autoTurn = true, still = false, zoom = 1, dim = false } = {}) {
  const light = dim ? LIGHT.dim : LIGHT.full
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const studio = createStudio(renderer)
  scene.environment = studio.texture
  scene.environmentIntensity = light.room

  const camera = new PerspectiveCamera(28, 1, 0.1, 40)
  const body = new Group()
  scene.add(body)

  const key = new DirectionalLight(0xffffff, light.key)
  key.position.set(4, 6, 4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 })
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.02
  const rim = new DirectionalLight(0xffffff, light.rim)
  rim.position.set(-5, 1.5, -4)
  // Two lamps close to the metal give each face a falloff instead of one flat tone.
  const lampRight = new PointLight(0xffffff, light.right, 9, 2)
  lampRight.position.set(2.6, 2.4, 2.6)
  const lampLeft = new PointLight(0xffffff, light.left, 8, 2)
  lampLeft.position.set(-2.9, -0.6, 2.4)
  const ember = new PointLight(0xffffff, 0, 4, 1.6)
  scene.add(key, rim, lampRight, lampLeft)
  body.add(ember)

  // --- parts ---------------------------------------------------------------
  const finishes = createFinishes()

  const blockGeometry = new RoundedBoxGeometry(2, 2, 2, 4, 0.26)
  const blockSets = finishes.blocks.map((material) => {
    const mesh = new InstancedMesh(blockGeometry, material, 4)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    for (let i = 0; i < 4; i++) mesh.setColorAt(i, new Color(1, 1, 1))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    body.add(mesh)
    return mesh
  })
  // Neighbouring corners get different finishes.
  const slots = VERTICES.map((_, i) => {
    const set = ((i & 1) + ((i >> 1) & 1) * 2) ^ (((i >> 2) & 1) * 3) ^ ((i >> 3) & 1)
    return { set, index: 0 }
  })
  const used = [0, 0, 0, 0]
  for (const slot of slots) slot.index = used[slot.set]++

  const ringSize = RING.length
  const beamVertices = EDGES.length * ringSize * 2
  const beamGeometry = new BufferGeometry()
  const beamPosition = dynamicAttribute(beamVertices, 3)
  const beamNormal = dynamicAttribute(beamVertices, 3)
  const beamColor = dynamicAttribute(beamVertices, 3)
  const beamUv = new BufferAttribute(new Float32Array(beamVertices * 2), 2)
  const beamIndex = []
  EDGES.forEach((_, e) => {
    const base = e * ringSize * 2
    for (let end = 0; end < 2; end++) {
      for (let k = 0; k < ringSize; k++) {
        beamUv.setXY(base + end * ringSize + k, k / (ringSize - 1) + e * 0.137, end)
      }
    }
    for (let k = 0; k < ringSize - 1; k++) {
      const a = base + k
      const b = a + 1
      const c = a + ringSize
      beamIndex.push(a, b, c + 1, a, c + 1, c)
    }
  })
  beamGeometry.setAttribute('position', beamPosition)
  beamGeometry.setAttribute('normal', beamNormal)
  beamGeometry.setAttribute('color', beamColor)
  beamGeometry.setAttribute('uv', beamUv)
  beamGeometry.setIndex(beamIndex)
  const beams = new Mesh(beamGeometry, finishes.beam)
  beams.castShadow = beams.receiveShadow = true
  beams.frustumCulled = false
  body.add(beams)

  const panelGeometry = new BufferGeometry()
  const panelPosition = dynamicAttribute(FACES.length * 4, 3)
  const panelNormal = dynamicAttribute(FACES.length * 4, 3)
  const panelColor = dynamicAttribute(FACES.length * 4, 4)
  panelGeometry.setAttribute('position', panelPosition)
  panelGeometry.setAttribute('normal', panelNormal)
  panelGeometry.setAttribute('color', panelColor)
  panelGeometry.setIndex(FACES.flatMap((_, f) => [0, 1, 2, 0, 2, 3].map((n) => f * 4 + n)))
  // Panels only add the light they reflect, so they never grey out the page behind them.
  const panelMaterial = new MeshPhysicalMaterial({
    color: 0x868583, metalness: 1, roughness: 0.34, transparent: true, vertexColors: true, side: DoubleSide,
    depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: SrcAlphaFactor,
    blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
  })
  const panels = new Mesh(panelGeometry, panelMaterial)
  panels.frustumCulled = false
  body.add(panels)

  // --- state ---------------------------------------------------------------
  let pose = identity()
  let turn = null
  let holdLeft = HOLD * 0.6
  let nextPlane = 0
  let selected = cell
  const heat = CELLS.map((_, i) => (i === cell ? 1 : 0))
  const tintColors = CELLS.map((_, i) => new Color(tints[i] ?? '#ffffff'))

  const points = VERTICES.map(() => new Vector3())
  const scales = new Float32Array(16)
  const vertexTint = VERTICES.map(() => new Color(1, 1, 1))
  const beamFrames = EDGES.map(() => null)

  let yaw = -0.62
  let pitch = 0.44
  let spin = 0
  const velocity = { yaw: 0, pitch: 0 }
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 }

  // --- 4D pose to 3D parts -------------------------------------------------
  const m4 = new Matrix4()
  const noTurn = new Quaternion()
  const scaleVector = new Vector3()
  const along = new Vector3()
  const side = new Vector3()
  const up = new Vector3()
  const candidate = new Vector3()
  const wanted = new Vector3()
  const white = new Color(1, 1, 1)
  const scratch = new Color()

  function project(m, v, target) {
    const p = apply(m, v)
    const s = projectionScale(p[W], EYE)
    target.set(p[0] * s, p[1] * s, p[2] * s)
    return s
  }

  /** Direction, square to the beam, that keeps its flat sides lined up with its neighbours. */
  function naturalSide(m, edge, out) {
    let best = -1
    const middle = VERTICES[edge.a].map((n, axis) => (axis === edge.axis ? 0 : n))
    for (let axis = 0; axis < 4; axis++) {
      if (axis === edge.axis) continue
      const ahead = middle.slice()
      const behind = middle.slice()
      ahead[axis] += 0.02
      behind[axis] -= 0.02
      project(m, ahead, candidate)
      project(m, behind, wanted)
      candidate.sub(wanted)
      const length = candidate.length()
      candidate.addScaledVector(along, -candidate.dot(along))
      const squareness = length > 1e-6 ? candidate.length() / length : 0
      if (squareness > best + 1e-4) {
        best = squareness
        out.copy(candidate).normalize()
      }
    }
    return out
  }

  function build(m, dt) {
    VERTICES.forEach((v, i) => {
      scales[i] = project(m, v, points[i])
    })

    const glow = new Vector3()
    let warmest = 0
    vertexTint.forEach((c) => c.copy(white))
    CELLS.forEach((c, i) => {
      if (heat[i] < 0.002) return
      scratch.copy(tintColors[i]).multiplyScalar(9)
      for (const v of c.vertices) vertexTint[v].lerp(scratch, heat[i] * 0.85)
      if (heat[i] > warmest) {
        warmest = heat[i]
        glow.set(0, 0, 0)
        for (const v of c.vertices) glow.addScaledVector(points[v], 1 / 8)
        ember.color.copy(tintColors[i])
      }
    })
    ember.position.copy(glow)
    ember.intensity = warmest * 5

    slots.forEach(({ set, index }, i) => {
      scaleVector.setScalar(BLOCK * scales[i])
      blockSets[set].setMatrixAt(index, m4.compose(points[i], noTurn, scaleVector))
      blockSets[set].setColorAt(index, vertexTint[i])
    })
    for (const set of blockSets) {
      set.instanceMatrix.needsUpdate = true
      set.instanceColor.needsUpdate = true
    }

    EDGES.forEach((edge, e) => {
      const from = points[edge.a]
      const to = points[edge.b]
      along.subVectors(to, from).normalize()
      const natural = naturalSide(m, edge, side.clone())
      if (!beamFrames[e]) {
        beamFrames[e] = natural.clone()
      } else {
        // Carry last frame's orientation over, then ease to the nearest matching flat side.
        const held = beamFrames[e]
        held.addScaledVector(along, -held.dot(along)).normalize()
        up.crossVectors(along, held)
        const quarter = Math.PI / 2
        let angle = Math.atan2(natural.dot(up), natural.dot(held))
        angle -= Math.round(angle / quarter) * quarter
        held.applyAxisAngle(along, angle * approach(9, dt))
      }
      side.copy(beamFrames[e])
      up.crossVectors(along, side)

      for (let end = 0; end < 2; end++) {
        const v = end ? edge.b : edge.a
        const centre = points[v]
        const half = BEAM * scales[v]
        const tint = vertexTint[v]
        for (let k = 0; k < ringSize; k++) {
          const [x, y, nx, ny] = RING[k]
          const n = e * ringSize * 2 + end * ringSize + k
          beamPosition.setXYZ(
            n,
            centre.x + (side.x * x + up.x * y) * half,
            centre.y + (side.y * x + up.y * y) * half,
            centre.z + (side.z * x + up.z * y) * half,
          )
          beamNormal.setXYZ(n, side.x * nx + up.x * ny, side.y * nx + up.y * ny, side.z * nx + up.z * ny)
          beamColor.setXYZ(n, tint.r, tint.g, tint.b)
        }
      }
    })
    beamPosition.needsUpdate = beamNormal.needsUpdate = beamColor.needsUpdate = true

    FACES.forEach((face, f) => {
      side.subVectors(points[face[1]], points[face[0]])
      up.subVectors(points[face[3]], points[face[0]])
      along.crossVectors(side, up)
      if (along.lengthSq() < 1e-8) along.set(0, 0, 1)
      along.normalize()
      let faceHeat = 0
      scratch.copy(white)
      CELLS.forEach((c, i) => {
        if (heat[i] > 0.002 && face.every((v) => VERTICES[v][c.axis] === c.sign)) {
          faceHeat = heat[i]
          scratch.lerp(tintColors[i], heat[i])
        }
      })
      const alpha = 0.2 + faceHeat * 0.75
      face.forEach((v, k) => {
        panelPosition.setXYZ(f * 4 + k, points[v].x, points[v].y, points[v].z)
        panelNormal.setXYZ(f * 4 + k, along.x, along.y, along.z)
        panelColor.setXYZW(f * 4 + k, scratch.r, scratch.g, scratch.b, alpha)
      })
    })
    panelPosition.needsUpdate = panelNormal.needsUpdate = panelColor.needsUpdate = true
  }

  // --- motion --------------------------------------------------------------
  function startTurn(axis, angle, seconds) {
    turn = { axis, angle, seconds, elapsed: 0 }
  }

  function finishTurn() {
    pose = snap(multiply(rotation(turn.axis, W, turn.angle), pose))
    turn = null
    holdLeft = HOLD
  }

  function currentPose() {
    if (!turn) return pose
    const t = easeInOut(Math.min(turn.elapsed / turn.seconds, 1))
    return multiply(rotation(turn.axis, W, turn.angle * t), pose)
  }

  function advance(dt) {
    if (turn) {
      turn.elapsed += dt
      if (turn.elapsed >= turn.seconds) finishTurn()
    }
    if (!turn) {
      const towards = selected === null ? null : turnToCentre(pose, CELLS[selected])
      if (towards) {
        startTurn(towards.axis, towards.angle, Math.abs(towards.angle) > 2 ? 2 : 1.5)
      } else if (autoTurn && selected === null) {
        holdLeft -= dt
        if (holdLeft <= 0) {
          startTurn(nextPlane % 3, (nextPlane % 2 ? -1 : 1) * (Math.PI / 2), TURN)
          nextPlane++
        }
      }
    }
    heat.forEach((h, i) => {
      heat[i] = h + ((i === selected ? 1 : 0) - h) * approach(3.2, dt)
    })

    spin += dt * 0.13
    yaw += velocity.yaw * dt
    pitch = Math.max(-1.2, Math.min(1.2, pitch + velocity.pitch * dt))
    velocity.yaw *= Math.exp(-2.4 * dt)
    velocity.pitch *= Math.exp(-2.4 * dt)
    pointer.easedX += (pointer.x - pointer.easedX) * approach(3, dt)
    pointer.easedY += (pointer.y - pointer.easedY) * approach(3, dt)
  }

  function draw(dt) {
    build(currentPose(), dt)
    body.rotation.set(pitch + pointer.easedY * 0.16, yaw + spin + pointer.easedX * 0.28, 0.12)
    // The softboxes drift, so light slides along the edges even while the pose is at rest.
    scene.environmentRotation.set(pointer.easedY * 0.3, spin * 1.7 + pointer.easedX * 0.7, 0)
    renderer.render(scene, camera)
  }

  // --- loop, size, input ---------------------------------------------------
  let frame = 0
  let last = 0
  let onScreen = true
  let disposed = false

  function tick(now) {
    frame = requestAnimationFrame(tick)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    advance(dt)
    draw(dt)
  }

  function updateLoop() {
    const shouldRun = !still && !disposed && onScreen && !document.hidden
    if (shouldRun && !frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    } else if (!shouldRun && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    // Fit the widest mid-turn pose inside the shorter side of the canvas.
    const reach = 2.4 / zoom
    const half = Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect)
    camera.position.set(0, 0, reach / half)
    camera.updateProjectionMatrix()
    if (!frame) draw(0)
  }

  const onPointerMove = (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1
    if (!drag) return
    const elapsed = Math.max((event.timeStamp - drag.time) / 1000, 0.008)
    const dx = (event.clientX - drag.x) * 0.006
    const dy = (event.clientY - drag.y) * 0.006
    yaw += dx
    pitch = Math.max(-1.2, Math.min(1.2, pitch + dy))
    velocity.yaw = velocity.yaw * 0.6 + (dx / elapsed) * 0.4
    velocity.pitch = velocity.pitch * 0.6 + (dy / elapsed) * 0.4
    drag = { x: event.clientX, y: event.clientY, time: event.timeStamp }
    if (still) draw(0)
  }
  let drag = null
  const onPointerDown = (event) => {
    if (event.button !== 0) return
    drag = { x: event.clientX, y: event.clientY, time: event.timeStamp }
    velocity.yaw = velocity.pitch = 0
    canvas.dataset.dragging = ''
  }
  const onPointerUp = () => {
    drag = null
    delete canvas.dataset.dragging
  }

  canvas.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)
  document.addEventListener('visibilitychange', updateLoop)
  const sizeObserver = new ResizeObserver(resize)
  sizeObserver.observe(canvas)
  const viewObserver = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    updateLoop()
  })
  viewObserver.observe(canvas)

  resize()
  updateLoop()

  return {
    /** Bring one of the 8 cells to the centre, or pass null to let the turns run freely. */
    setCell(index) {
      selected = index
      if (!still) return
      const towards = index === null ? null : turnToCentre(pose, CELLS[index])
      if (towards) pose = snap(multiply(rotation(towards.axis, W, towards.angle), pose))
      heat.forEach((_, i) => { heat[i] = i === index ? 1 : 0 })
      beamFrames.fill(null)
      draw(0)
    },
    dispose() {
      disposed = true
      updateLoop()
      sizeObserver.disconnect()
      viewObserver.disconnect()
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      document.removeEventListener('visibilitychange', updateLoop)
      blockGeometry.dispose()
      beamGeometry.dispose()
      panelGeometry.dispose()
      panelMaterial.dispose()
      for (const set of blockSets) set.dispose()
      finishes.dispose()
      studio.dispose()
      // The canvas keeps its GL context, so hand it back clean for the next renderer.
      const gl = renderer.getContext()
      renderer.dispose()
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    },
  }
}
