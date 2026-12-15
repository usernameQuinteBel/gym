import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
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

const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

// levels: { muscle: 0..5 }, focus: spiergroep om in te zoomen (detailpagina)
export default function MuscleViewer({ levels = {}, focus = null, onSelect, height = 560, autoRotate = false }) {
  const mountRef = useRef(null)
  const stateRef = useRef({})
  const [hover, setHover] = useState(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  // Scène één keer opbouwen
  useEffect(() => {
    const mount = mountRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 10000)
    camera.position.set(0, 0, 3400)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a95, 1.6))
    const key = new THREE.DirectionalLight(0xffffff, 1.6)
    key.position.set(600, 900, 1400)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xffffff, 0.7)
    rim.position.set(-800, 400, -1200)
    scene.add(rim)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.enablePan = false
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
    const ro = new ResizeObserver(resize)
    ro.observe(mount)
    resize()

    function pick(e) {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(meshes, false).find((h) => h.object.visible && h.object.userData.muscle !== 'other')
      return hit?.object.userData.muscle ?? null
    }

    const onMove = (e) => {
      const m = pick(e)
      stateRef.current.hover = m
      setHover(m)
      renderer.domElement.style.cursor = m ? 'pointer' : 'grab'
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
    const onLeave = () => { stateRef.current.hover = null; setHover(null) }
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
            o.material = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.02, transparent: true })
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
      if (camGoal.pos) {
        camera.position.lerp(camGoal.pos, 0.12)
        controls.target.lerp(camGoal.target, 0.12)
        if (camera.position.distanceTo(camGoal.pos) < 2) camGoal.pos = null
      }
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    Object.assign(stateRef.current, { scene, camera, controls, root, camGoal, renderer })

    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      controls.dispose()
      meshes.forEach((m) => m.material.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  stateRef.current.onSelect = onSelect

  // Kleuren volgens trainingsniveau, of nadruk op één spiergroep
  useEffect(() => {
    const s = stateRef.current
    s.applyColors = () => {
      const lvl = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Color(cssVar(`--lvl-${i}`) || '#888'))
      const neutral = new THREE.Color(cssVar('--model-neutral') || '#cfcfd4')
      const accent = new THREE.Color(cssVar('--model-focus') || '#33395C')
      for (const m of s.meshes ?? []) {
        const name = m.userData.muscle
        const isHover = s.hover === name && !focus
        if (focus) {
          const on = name === focus || MUSCLE_GROUP_OF[name] === focus
          m.material.color.copy(on ? accent : neutral)
          m.material.opacity = on ? 1 : 0.22
          m.material.depthWrite = on
          m.renderOrder = on ? 1 : 0
        } else {
          m.material.color.copy(name === 'other' ? neutral : lvl[levels[name] ?? 0])
          m.material.opacity = 1
          m.material.depthWrite = true
          m.material.emissive = new THREE.Color(isHover ? 0x222233 : 0x000000)
        }
      }
    }
    s.applyColors()
  }, [levels, focus, hover])

  // Camera naar de gekozen spiergroep
  useEffect(() => {
    const s = stateRef.current
    s.applyFocus = (instant = false) => {
      if (!s.meshes?.length) return
      s.controls.autoRotate = autoRotate && !focus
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
      const dist = Math.max(focus ? size * 1.9 : size * 1.75, focus ? 420 : 600)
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
    const obs = new MutationObserver(re)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => { mq.removeEventListener('change', re); obs.disconnect() }
  }, [])

  return (
    <div className="viewer" style={{ height }}>
      <div ref={mountRef} className="viewer-canvas" />
      {!ready && !error && <div className="viewer-overlay"><div className="spinner" /></div>}
      {error && <div className="viewer-overlay error">Model kon niet laden: {error}</div>}
      {!focus && hover && <p className="viewer-name" aria-live="polite">{MUSCLE_NAMES[hover]}</p>}
    </div>
  )
}
