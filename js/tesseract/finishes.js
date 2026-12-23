// Surface finishes and studio lighting, all generated in code. No image files.
import {
  BoxGeometry, CanvasTexture, Color, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PMREMGenerator, RepeatWrapping, Scene,
} from '../lib/three.min.js'

// Small seeded generator, so the metal looks the same on every load.
function seeded(seed) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function paint(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext('2d'), size)
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.anisotropy = 8
  return texture
}

const grey = (n) => `rgb(${n},${n},${n})`

const DRAW = {
  // Long hairlines, as left by a belt sander.
  brushed(ctx, size) {
    const rand = seeded(11)
    ctx.fillStyle = grey(150)
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < size * 5; i++) {
      ctx.fillStyle = grey(Math.round(95 + rand() * 130))
      ctx.globalAlpha = 0.35
      ctx.fillRect(rand() * size - size / 3, rand() * size, size * (0.2 + rand()), 0.7)
    }
  },
  // Fine milled grooves.
  milled(ctx, size) {
    ctx.fillStyle = grey(190)
    ctx.fillRect(0, 0, size, size)
    ctx.fillStyle = grey(70)
    for (let y = 0; y < size; y += 16) ctx.fillRect(0, y, size, 6)
  },
  // Bead-blasted grain.
  blasted(ctx, size) {
    const rand = seeded(29)
    ctx.fillStyle = grey(165)
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < size * size * 0.16; i++) {
      ctx.fillStyle = grey(Math.round(70 + rand() * 185))
      ctx.globalAlpha = 0.55
      const r = 0.6 + rand() * 1.1
      ctx.fillRect(rand() * size, rand() * size, r, r)
    }
  },
}

/** Lets a tint above 1 glow a little, so a selected cell reads as hot metal. */
function addHeatGlow(material) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR )
        totalEmissiveRadiance += max( vColor.rgb - vec3( 1.0 ), vec3( 0.0 ) ) * 0.05;
      #endif`,
    )
  }
  return material
}

export function createFinishes() {
  const textures = {
    brushed: paint(512, DRAW.brushed),
    milled: paint(256, DRAW.milled),
    blasted: paint(512, DRAW.blasted),
  }
  const beamGrain = textures.brushed.clone()
  beamGrain.repeat.set(0.3, 1.3)
  beamGrain.rotation = Math.PI / 2
  beamGrain.needsUpdate = true

  const metal = (options) =>
    addHeatGlow(new MeshPhysicalMaterial({
      color: 0x78787a,
      metalness: 1,
      roughness: 0.46,
      clearcoat: 0.2,
      clearcoatRoughness: 0.36,
      ...options,
    }))

  const blocks = [
    metal({ color: 0x6c6c6e, roughness: 0.74, roughnessMap: textures.brushed, bumpMap: textures.brushed, bumpScale: 1.4 }),
    metal({ color: 0x646466, roughness: 0.5, bumpMap: textures.milled, bumpScale: 0.8, clearcoat: 0 }),
    metal({ color: 0x6e6e70, roughness: 0.88, roughnessMap: textures.blasted, bumpMap: textures.blasted, bumpScale: 2.6, clearcoat: 0 }),
    metal({ color: 0x505052, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.28 }),
  ]
  const beam = metal({
    color: 0x656567, roughness: 0.7, roughnessMap: beamGrain, bumpMap: beamGrain, bumpScale: 0.9, vertexColors: true,
  })

  return {
    blocks,
    beam,
    dispose() {
      for (const m of [...blocks, beam]) m.dispose()
      for (const t of [...Object.values(textures), beamGrain]) t.dispose()
    },
  }
}

/** A black studio with a few softboxes: the metal shows nothing but their reflections. */
export function createStudio(renderer) {
  const studio = new Scene()
  studio.background = new Color(0x020203)
  const box = new BoxGeometry(1, 1, 1)
  const materials = []
  const softbox = (intensity, position, scale) => {
    const material = new MeshBasicMaterial({ color: new Color().setRGB(intensity, intensity, intensity * 1.01) })
    materials.push(material)
    const mesh = new Mesh(box, material)
    mesh.position.set(...position)
    mesh.scale.set(...scale)
    mesh.lookAt(0, 0, 0)
    studio.add(mesh)
  }
  softbox(10, [6, 7, 4], [4.2, 1.8, 0.1])
  softbox(8, [-8, 3, 3], [0.8, 7, 0.1])
  softbox(5, [2, -7, 5], [7, 0.7, 0.1])
  softbox(8, [-3, 5, -8], [5, 1.1, 0.1])
  softbox(3.2, [3.5, 0.5, 9], [0.9, 6, 0.1])
  softbox(0.5, [-3, 0, 10], [7, 7, 0.1])

  const generator = new PMREMGenerator(renderer)
  const target = generator.fromScene(studio, 0.015)
  generator.dispose()
  box.dispose()
  for (const m of materials) m.dispose()
  return target
}
