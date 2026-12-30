// The sky, the ground and someone to compare the tree with, and pictures of a tree without them.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createGrove, treeParts } from '../dist/index.js'

const HORIZON = '#cfe6ee'
export const small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 700
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** How wide and how tall a tree is, with its flowers and roots. */
export function sizeOf(look, options) {
  const { bark, leaves, flowers } = treeParts(look, { ...options, detail: 2 })
  const box = new THREE.Box3()
  for (const g of [bark, leaves, flowers]) if (g?.index.count) { g.computeBoundingBox(); box.union(g.boundingBox) }
  return { high: box.max.y, wide: Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z) * 2 }
}

function person() {
  const paint = new THREE.MeshBasicMaterial({ color: '#2c4a45', fog: true }), group = new THREE.Group()
  const add = (g, x, y) => group.add(new THREE.Mesh(g, paint).translateX(x).translateY(y))
  add(new THREE.SphereGeometry(0.115, 20, 14), 0, 1.585)
  add(new THREE.CapsuleGeometry(0.15, 0.42, 6, 16), 0, 1.1)
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.075, 0.68, 6, 12), s * 0.085, 0.42)
    add(new THREE.CapsuleGeometry(0.048, 0.52, 6, 10), s * 0.215, 1.06)
  }
  return group
}

export function stage(canvas, pictures) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 3000)
  const controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, enablePan: false, maxPolarAngle: 1.555, minPolarAngle: 0.5 })
  // Two fingers zoom on a phone, and one scrolls the page or turns the tree. A wheel scrolls the page.
  controls.enableZoom = small
  canvas.style.touchAction = 'pan-y'
  // The sky meets the ground's haze at the horizon, wherever the camera looks.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { low: { value: new THREE.Color(HORIZON) }, high: { value: new THREE.Color('#6fb0df') } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 low, high; varying vec3 vWay; void main() { gl_FragColor = vec4(mix(low, high, pow(clamp(normalize(vWay).y * 2.6, 0.0, 1.0), 0.75)), 1.0);\n#include <colorspace_fragment>\n}',
  }))
  sky.renderOrder = -1
  sky.frustumCulled = false
  scene.fog = new THREE.Fog(HORIZON, 40, 420)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1500, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#a5b981' }))
  const somebody = person()
  scene.add(sky, ground, somebody)

  let grove, turn = 0, last = 0, seen = true, dirty = true
  function size() {
    const { clientWidth: w, clientHeight: h } = canvas
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(() => { size(); if (framed) frame(framed) }).observe(canvas)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting }).observe(canvas)
  let framed
  function frame({ high, wide, wood, reach }) {
    framed = { high, wide, wood, reach }
    const half = Math.tan(camera.fov * Math.PI / 360), away = wood ? reach * 1.25 : Math.max(high * 0.68 / half, wide * 0.56 / half / camera.aspect) + wide * 0.3
    const way = camera.position.clone().sub(controls.target).setY(0)
    if (way.lengthSq() < 0.01) way.set(0.25, 0, 1)
    way.normalize().multiplyScalar(away)
    controls.target.set(0, wood ? 0 : high * 0.4, 0)
    camera.position.set(way.x, wood ? high + reach * 0.3 : Math.max(1.6, high * 0.3), way.z)
    scene.fog.near = wood ? reach * 1.5 : away * 1.6; scene.fog.far = wood ? reach * 8 : away * 9
    somebody.position.set(wide * 0.36 + 0.7, 0, 0.8).applyAxisAngle(camera.up, Math.atan2(way.x, way.z))
    somebody.visible = !wood
    controls.update()
    dirty = true
  }
  function draw(now) {
    requestAnimationFrame(draw)
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (!seen || document.hidden || !grove) return
    if (controls.update()) dirty = true
    if (still.matches && !dirty) return
    dirty = false
    if (!still.matches) grove.uniforms.uWind.value = turn += dt
    somebody.lookAt(camera.position.x, 0, camera.position.z)
    sky.position.copy(camera.position)
    camera.updateMatrixWorld()
    grove.follow(camera, dt)
    renderer.render(scene, camera)
  }
  size()
  requestAnimationFrame(draw)
  let revision = 0
  return {
    renderer, camera,
    /** Shows a list of trees. The last call wins. */
    async plant(spots, bloom, view) {
      const mine = ++revision, one = spots.length === 1
      const next = await createGrove(spots, { pictures, cover: true, shadows: true, small, ...(one && { variants: 1000, reach: [900, 901, 902, 903] }) })
      if (mine !== revision) return next.dispose()
      next.uniforms.uBloom.value = bloom
      if (grove) { scene.remove(grove.object); grove.dispose() }
      grove = next
      scene.add(grove.object)
      if (view) frame(view)
      dirty = true
    },
    bloom(value) { if (grove) grove.uniforms.uBloom.value = value; dirty = true },
  }
}

/** Takes pictures of single trees with nothing behind them. Drawn larger and made smaller, because soft edges need a background. */
export function photographer(pictures) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setClearColor(0, 0)
  return async function photo(look, { height, seed, bloom }, width, tall = width, side = [0.25, 0.1, 1]) {
    const { high, wide } = sizeOf(look, { height, seed, bloom })
    const grove = await createGrove([{ plant: look, x: 0, z: 0, height, seed }], { pictures, variants: 1000, reach: [9000, 9001, 9002, 9003] })
    grove.uniforms.uBloom.value = bloom
    const scene = new THREE.Scene().add(grove.object), camera = new THREE.PerspectiveCamera(12, width / tall, 1, 9000)
    const half = Math.tan(6 * Math.PI / 180), away = Math.max(high * 0.53 / half, wide * 0.53 / half / camera.aspect) + wide / 2
    camera.position.set(...side).normalize().multiplyScalar(away)
    camera.position.y += high / 2
    camera.lookAt(0, high / 2, 0)
    camera.updateMatrixWorld()
    renderer.setSize(width * 2, tall * 2, false)
    grove.follow(camera)
    renderer.render(scene, camera)
    const out = document.createElement('canvas'), brush = out.getContext('2d')
    out.width = width; out.height = tall
    brush.imageSmoothingQuality = 'high'
    brush.drawImage(renderer.domElement, 0, 0, width, tall)
    grove.dispose()
    return out
  }
}
