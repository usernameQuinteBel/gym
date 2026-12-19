import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

// Delen zonder spiergroep: huid (hoofd, handen, voeten), restspieren en het lichaam eronder
const PASSIVE = new Set(['other', 'skin', 'body', 'bone', 'eye', 'iris'])
import { MUSCLE_NAMES, MUSCLE_GROUP_OF } from '@gym/shared/muscles'

// 3D-spiermodel: geometrie uit BodyParts3D (© The Database Center for Life
// Science, CC BY 4.0), vereenvoudigd en samengevoegd per spiergroep.
// Draaien met slepen, zoomen met scrollen, klikken op een spier.

let modelPromise = null
function loadModel() {
  if (!modelPromise) {
    const loader = new GLTFLoader()
    loader.setMeshoptDecoder(MeshoptDecoder)
    modelPromise = loader.loadAsync('/models/muscles.glb')
  }
  return modelPromise
}

// Spieren die (deels) onder andere liggen: bij aanwijzen wordt de rest doorzichtig
const DEEP = new Set(['rhomboids', 'serratus', 'teres_major', 'infraspinatus', 'brachialis', 'vastus_intermedius', 'soleus', 'glute_med', 'traps_mid', 'adductors', 'semimembranosus', 'forearm_extensors', 'triceps_medial', 'erectors'])

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

// levels: { muscle: 0..5 }, focus: spiergroep om in te zoomen (detailpagina)
// highlight: spier die van buitenaf oplicht (bv. hover in een lijst)
// describe(muscle): extra regel in het label bij de cursor
export default function MuscleViewer({ levels = {}, focus = null, onSelect, onHover, highlight = null, describe, height = 560, autoRotate = false, zoom = true }) {
  const mountRef = useRef(null)
  const tipRef = useRef(null)
  const stateRef = useRef({})
  const [hover, setHover] = useState(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  // Scène één keer opbouwen
  useEffect(() => {
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    // Linux (WebKitGTK) is trager: minder pixels renderen
    const slow = /Linux/i.test(navigator.userAgent) && '__TAURI_INTERNALS__' in window
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, slow ? 1 : 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    // Zachte omgevingsbelichting, zodat de vormen van de spieren beter uitkomen
    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.3
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 10000)
    camera.position.set(0, 0, 3700)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a95, 0.95))
    const key = new THREE.DirectionalLight(0xffffff, 1.5)
    key.position.set(600, 900, 1400)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xffffff, 0.7)
    rim.position.set(-800, 400, -1200)
    scene.add(rim)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
    controls.enableZoom = zoom
    controls.minDistance = 500
    controls.maxDistance = 4500
    controls.autoRotateSpeed = 0.8

    const root = new THREE.Group()
    root.rotation.x = -Math.PI / 2   // model staat met Z omhoog
    scene.add(root)

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let meshes = []
    let downAt = null
    let frame = 0
    const camGoal = { pos: null, target: null }

    function resize() {
      const w = mount.clientWidth
      const h = mount.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(() => { resize(); stateRef.current.invalidate?.() })
    ro.observe(mount)
    resize()

    function pick(e) {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(meshes, false).find((h) => h.object.visible && !PASSIVE.has(h.object.userData.muscle))
      return hit?.object.userData.muscle ?? null
    }

    const setHovered = (m) => {
      if (stateRef.current.hover === m) return
      stateRef.current.hover = m
      setHover(m)
      stateRef.current.onHover?.(m)
    }
    const onMove = (e) => {
      if (e.buttons) return // tijdens draaien niet wisselen
      const m = pick(e)
      setHovered(m)
      renderer.domElement.style.cursor = m ? 'pointer' : 'grab'
      const tip = tipRef.current
      if (tip) {
        const rect = mount.getBoundingClientRect()
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        const w = tip.offsetWidth || 180
        const h = tip.offsetHeight || 48
        const left = x + 14 + w > rect.width ? x - 14 - w : x + 14
        const top = y + 14 + h > rect.height ? y - 14 - h : y + 14
        tip.style.transform = `translate(${Math.max(4, left)}px, ${Math.max(4, top)}px)`
      }
    }
    const onDown = (e) => { downAt = { x: e.clientX, y: e.clientY } }
    const onUp = (e) => {
      if (!downAt) return
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y)
      downAt = null
      if (moved > 5) return // slepen = draaien, geen klik
      const m = pick(e)
      if (m) stateRef.current.onSelect?.(m)
    }
    const onLeave = () => setHovered(null)
    // Alleen tekenen als er iets verandert, niet elke frame
    let dirty = true
    const invalidate = () => { dirty = true }
    stateRef.current.invalidate = invalidate
    controls.addEventListener('change', invalidate)
    ;['pointermove', 'pointerdown', 'pointerup', 'pointerleave', 'wheel'].forEach((ev) => renderer.domElement.addEventListener(ev, invalidate, { passive: true }))
    renderer.domElement.addEventListener('pointermove', onMove)
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)
    renderer.domElement.addEventListener('pointerleave', onLeave)

    loadModel()
      .then((gltf) => {
        const model = gltf.scene.clone(true)
        model.traverse((o) => {
          if (o.isMesh) {
            const muscle = o.name.replace(/_\d+$/, '') || o.parent?.name
            o.userData.muscle = muscle
            if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals()
            o.material = new THREE.MeshStandardMaterial({ roughness: o.userData.muscle === 'skin' ? 0.7 : o.userData.muscle === 'bone' ? 0.8 : 0.5, metalness: 0, transparent: true, side: THREE.DoubleSide })
            meshes.push(o)
          }
        })
        root.add(model)
        stateRef.current.meshes = meshes
        stateRef.current.applyColors?.()
        stateRef.current.applyFocus?.(true)
        setReady(true)
      })
      .catch((e) => setError(e.message))

    function animate() {
      frame = requestAnimationFrame(animate)
      if (document.hidden) return
      if (camGoal.pos) dirty = true
      if (camGoal.pos) {
        camera.position.lerp(camGoal.pos, 0.12)
        controls.target.lerp(camGoal.target, 0.12)
        if (camera.position.distanceTo(camGoal.pos) < 2) camGoal.pos = null
      }
      for (const m of meshes) { const g = m.userData.goal; if (g) { m.material.color.lerp(g[0], 0.12); m.material.emissive.lerp(g[1], 0.12) } }
      if (controls.update()) dirty = true
      // kleuren die nog naar hun doel vloeien: blijven tekenen tot ze er zijn
      if (meshes.some((m) => {
        const g = m.userData.goal
        if (!g) return false
        const c = m.material.color
        if (Math.abs(c.r - g[0].r) + Math.abs(c.g - g[0].g) + Math.abs(c.b - g[0].b) < 0.003) { c.copy(g[0]); m.material.emissive.copy(g[1]); return false }
        return true
      })) dirty = true
      if (!dirty) return
      dirty = false
      renderer.render(scene, camera)
    }
    animate()

    Object.assign(stateRef.current, { scene, camera, controls, root, camGoal, renderer })

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      controls.dispose()
      meshes.forEach((m) => m.material.dispose())
      scene.environment?.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  stateRef.current.onSelect = onSelect
  stateRef.current.onHover = onHover
  const active = focus ? null : (hover ?? highlight)

  // Kleuren volgens trainingsniveau; de spier onder de muis licht op in de
  // accentkleur en de rest vervaagt, zodat duidelijk is welke spier het is.
  useEffect(() => {
    const s = stateRef.current
    s.applyColors = () => {
      s.invalidate?.()
      const lvl = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Color(cssVar(`--lvl-${i}`) || '#888'))
      const neutral = new THREE.Color(cssVar('--model-neutral') || '#cfcfd4')
      const accent = new THREE.Color(cssVar('--model-focus') || '#33395C')
      const glow = new THREE.Color(cssVar('--model-glow') || '#1a1d33')
      const black = new THREE.Color(0x000000)
      const prev = (s.meshes ?? []).map((m) => [m.material.color.clone(), m.material.emissive.clone()])
      for (const m of s.meshes ?? []) {
        const name = m.userData.muscle
        if (name === 'body') {
          // donkere kern onder de spieren; weg bij inzoomen of doorkijken
          m.visible = !focus && !(active && DEEP.has(active))
          m.material.color.copy(neutral).lerp(black, 0.22)
          m.material.emissive.copy(black)
          continue
        }
        if (focus) {
          const on = name === focus || MUSCLE_GROUP_OF[name] === focus
          m.material.color.copy(on ? accent : neutral)
          m.material.emissive.copy(black)
          m.material.opacity = on ? 1 : 0.22
          m.material.depthWrite = on
          m.renderOrder = on ? 1 : 0
          continue
        }
        const white = new THREE.Color(0xffffff)
        const base = name === 'bone' ? neutral.clone().lerp(white, 0.45)
          : name === 'eye' ? neutral.clone().lerp(white, 0.3)
          : name === 'iris' ? neutral.clone().lerp(black, 0.55)
          : name === 'skin' ? neutral.clone().lerp(white, 0.2)
          : PASSIVE.has(name) ? neutral.clone() : lvl[levels[name] ?? 0].clone()
        const xray = active && DEEP.has(active) && name !== active
        m.material.opacity = xray ? 0.28 : 1
        m.material.depthWrite = !xray
        m.renderOrder = name === active ? 2 : 0
        if (!active) {
          m.material.color.copy(base)
          m.material.emissive.copy(black)
        } else if (name === active) {
          m.material.color.copy(accent)
          m.material.emissive.copy(glow)
        } else {
          m.material.color.copy(base.lerp(neutral, 0.6))
          m.material.emissive.copy(black)
        }
      }
      // Kleuren vloeien zacht naar hun nieuwe waarde (zie animate)
      ;(s.meshes ?? []).forEach((m, i) => {
        m.userData.goal = [m.material.color.clone(), m.material.emissive.clone()]
        if (s.smooth) { m.material.color.copy(prev[i][0]); m.material.emissive.copy(prev[i][1]) }
      })
      if (s.meshes?.length) s.smooth = true
      s.controls.autoRotate = autoRotate && !focus && !active
    }
    s.applyColors()
  }, [levels, focus, active, autoRotate])

  // Camera naar de gekozen spiergroep
  useEffect(() => {
    const s = stateRef.current
    s.applyFocus = (instant = false) => {
      s.invalidate?.()
      if (!s.meshes?.length) return
      s.controls.autoRotate = autoRotate && !focus && !s.hover
      const box = new THREE.Box3()
      const targets = focus ? s.meshes.filter((m) => m.userData.muscle === focus || MUSCLE_GROUP_OF[m.userData.muscle] === focus) : s.meshes
      const v = new THREE.Vector3()
      for (const m of targets) {
        m.updateWorldMatrix(true, false)
        const pos = m.geometry.attributes.position
        for (let i = 0; i < pos.count; i += 3) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)
          // Bij een spier alleen de rechterhelft van het lichaam (x > 0) in beeld
          if (!focus || v.x > 0) box.expandByPoint(v)
        }
      }
      if (box.isEmpty()) targets.forEach((m) => box.expandByObject(m))
      const center = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3()).length()
      const dist = Math.max(focus ? size * 1.9 : size * 1.95, focus ? 420 : 600)
      const BACK = ['back', 'glutes', 'hamstrings', 'triceps', 'calves', 'delt_rear', 'traps_upper', 'traps_mid', 'traps_lower', 'lats', 'rhomboids', 'teres_major', 'infraspinatus', 'erectors', 'triceps_long', 'triceps_lateral', 'triceps_medial', 'glute_max', 'biceps_femoris', 'semitendinosus', 'semimembranosus', 'gastrocnemius', 'soleus', 'forearm_extensors']
      const SIDE = ['delt_side', 'obliques', 'vastus_lateralis', 'glute_med', 'serratus', 'brachioradialis']
      const dir = !focus
        ? new THREE.Vector3(0, 0.08, 1)
        : SIDE.includes(focus) ? new THREE.Vector3(1, 0.1, 0.25)
        : BACK.includes(focus) ? new THREE.Vector3(0.35, 0.1, -1)
        : new THREE.Vector3(0.35, 0.1, 1)
      dir.normalize()
      const pos = center.clone().add(dir.multiplyScalar(dist))
      if (instant) {
        s.camera.position.copy(pos)
        s.controls.target.copy(center)
      } else {
        s.camGoal.pos = pos
        s.camGoal.target = center
      }
    }
    s.applyFocus(!ready)
  }, [focus, ready, autoRotate])

  // Thema wisselen: kleuren opnieuw lezen
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const re = () => stateRef.current.applyColors?.()
    mq.addEventListener('change', re)
    window.addEventListener('accentchange', re)
    const obs = new MutationObserver(re)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mq.removeEventListener('change', re); window.removeEventListener('accentchange', re); obs.disconnect() }
  }, [])

  return (
    <div className="viewer" style={{ height }}>
      <div ref={mountRef} className="viewer-canvas" />
      {!ready && !error && <div className="viewer-overlay"><div className="spinner" /></div>}
      {error && <div className="viewer-overlay error">Model kon niet laden: {error}</div>}
      <div ref={tipRef} className="viewer-tip" hidden={focus || !hover} aria-live="polite">
        {hover && <><strong>{MUSCLE_NAMES[hover]}</strong>{describe && <span>{describe(hover)}</span>}</>}
      </div>
    </div>
  )
}
