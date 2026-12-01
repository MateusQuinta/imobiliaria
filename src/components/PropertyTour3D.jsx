import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  Play,
  Pause,
  Sun,
  Sunset,
  Moon,
  Eye,
  Box,
  Sparkles,
  X,
  RotateCcw,
} from 'lucide-react'

const STYLES = {
  moderno: {
    label: 'Moderno',
    wall: 0xf4f1ea,
    floor: 0xd6cfc2,
    wood: 0x8d6e53,
    sofa: 0x3b4252,
    accent: 0xc9952a,
    bedding: 0xe5e7eb,
  },
  escandinavo: {
    label: 'Escandinavo',
    wall: 0xffffff,
    floor: 0xe9dfd1,
    wood: 0xc8a97e,
    sofa: 0x9ca3af,
    accent: 0x6b7280,
    bedding: 0xf9fafb,
  },
  luxo: {
    label: 'Luxo Aconchegante',
    wall: 0xede6da,
    floor: 0x9e8368,
    wood: 0x4a3525,
    sofa: 0x1e293b,
    accent: 0xd4af37,
    bedding: 0xf3ead8,
  },
}

const LIGHTING = {
  manha: {
    label: 'Manhã',
    sky: 0xdbeafe,
    ambient: 0xffffff,
    ambientInt: 0.85,
    sunColor: 0xfffbeb,
    sunInt: 1.15,
    sunPos: [10, 14, 8],
    lampInt: 0,
  },
  pordosol: {
    label: 'Pôr do Sol',
    sky: 0xfed7aa,
    ambient: 0xffedd5,
    ambientInt: 0.6,
    sunColor: 0xf97316,
    sunInt: 1.35,
    sunPos: [-12, 5, 10],
    lampInt: 0.6,
  },
  noite: {
    label: 'Noite',
    sky: 0x0f172a,
    ambient: 0x334155,
    ambientInt: 0.45,
    sunColor: 0x94a3b8,
    sunInt: 0.35,
    sunPos: [-8, 12, -8],
    lampInt: 2.2,
  },
}

export default function PropertyTour3D({ property, onClose }) {
  const mountRef = useRef(null)
  const dialogRef = useRef(null)
  const viewModeRef = useRef('dollhouse')
  const keysRef = useRef({})
  const [renderError, setRenderError] = useState(false)
  const [styleKey, setStyleKey] = useState('moderno')
  const [timeKey, setTimeKey] = useState('manha')
  const [viewMode, setViewMode] = useState('dollhouse') // 'dollhouse' | 'firstperson'
  const [tourPlaying, setTourPlaying] = useState(false)
  const [tourCaption, setTourCaption] = useState({
    room: 'Vista Geral (Casa de Bonecas)',
    detail: `${property?.area || 180} m² · Arraste para girar ou inicie o Tour Guiado`,
  })

  const sceneRef = useRef(null)
  const materialsRef = useRef({})
  const lightsRef = useRef({})
  const cameraRef = useRef(null)
  const controlsRef = useRef(null)
  const tourStateRef = useRef({ active: false, step: 0, progress: 0 })

  const area = Number(property?.area) || 180
  const beds = Number(property?.beds) || 3

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = [...dialogRef.current.querySelectorAll('button:not(:disabled), a[href]')]
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKey)
      previousFocus?.focus()
    }
  }, [onClose])

  const tourStops = useMemo(() => [
    {
      room: 'Sala de Estar Integrada',
      detail: `${Math.round(area * 0.28)} m² · Pé-direito amplo e iluminação natural`,
      pos: [1.5, 1.8, 4.2],
      target: [-1.5, 1.0, 0.5],
    },
    {
      room: 'Cozinha Gourmet & Jantar',
      detail: `${Math.round(area * 0.18)} m² · Ilha central e integração com a área social`,
      pos: [4.2, 1.8, 1.5],
      target: [1.8, 0.9, -1.5],
    },
    {
      room: `Suíte Principal (${beds} dormitórios)`,
      detail: `${Math.round(area * 0.22)} m² · Conforto, privacidade e acabamento nobre`,
      pos: [-1.2, 1.8, -1.2],
      target: [-3.5, 0.9, -3.2],
    },
    {
      room: 'Varanda & Área Verde',
      detail: `${Math.round(area * 0.14)} m² · Espaço perfeito para receber família e amigos`,
      pos: [3.2, 1.9, 5.2],
      target: [0, 0.8, 3.2],
    },
    {
      room: 'Vista Casa de Bonecas',
      detail: `${area} m² totais · ${property?.neighborhood || 'Taubaté'}`,
      pos: [11, 10, 11],
      target: [0, 0, 0],
    },
  ], [area, beds, property?.neighborhood])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const width = container.clientWidth || 800
    const height = container.clientHeight || 500

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(LIGHTING.manha.sky)
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100)
    camera.position.set(11, 10, 11)
    cameraRef.current = camera

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true })
    } catch {
      setRenderError(true)
      return
    }
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.maxPolarAngle = Math.PI / 2 - 0.04
    controls.minDistance = 2
    controls.maxDistance = 24
    controlsRef.current = controls

    // Luzes
    const ambient = new THREE.AmbientLight(LIGHTING.manha.ambient, LIGHTING.manha.ambientInt)
    scene.add(ambient)

    const sun = new THREE.DirectionalLight(LIGHTING.manha.sunColor, LIGHTING.manha.sunInt)
    sun.position.set(...LIGHTING.manha.sunPos)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    scene.add(sun)

    const lamp1 = new THREE.PointLight(0xffb74d, 0, 9)
    lamp1.position.set(-1.5, 2.3, 1.5)
    scene.add(lamp1)

    const lamp2 = new THREE.PointLight(0xffb74d, 0, 9)
    lamp2.position.set(2.5, 2.3, -1.5)
    scene.add(lamp2)

    lightsRef.current = { ambient, sun, lamp1, lamp2 }

    // Materiais compartilhados (atualizados dinamicamente pelo seletor de estilo)
    const st = STYLES.moderno
    const mats = {
      wall: new THREE.MeshStandardMaterial({ color: st.wall, roughness: 0.85 }),
      floor: new THREE.MeshStandardMaterial({ color: st.floor, roughness: 0.65 }),
      wood: new THREE.MeshStandardMaterial({ color: st.wood, roughness: 0.6 }),
      sofa: new THREE.MeshStandardMaterial({ color: st.sofa, roughness: 0.8 }),
      accent: new THREE.MeshStandardMaterial({ color: st.accent, roughness: 0.4, metalness: 0.2 }),
      bedding: new THREE.MeshStandardMaterial({ color: st.bedding, roughness: 0.85 }),
      glass: new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 }),
      grass: new THREE.MeshStandardMaterial({ color: 0x6b8e4e, roughness: 0.95 }),
    }
    materialsRef.current = mats

    // Base gramado / terreno
    const ground = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 14), mats.grass)
    ground.position.set(0, -0.15, 0)
    ground.receiveShadow = true
    scene.add(ground)

    // Piso da casa (10m x 8m)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 8), mats.floor)
    floor.position.set(0, 0, 0)
    floor.receiveShadow = true
    scene.add(floor)

    const addWall = (w, h, d, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.wall)
      m.position.set(x, y, z)
      m.castShadow = true
      m.receiveShadow = true
      scene.add(m)
    }

    const wallH = 2.6
    // Paredes externas (planta baixa aberta em estilo casa de bonecas)
    addWall(10, wallH, 0.18, 0, wallH / 2, -4) // fundo
    addWall(0.18, wallH, 8, -5, wallH / 2, 0) // esquerda
    addWall(0.18, wallH, 8, 5, wallH / 2, 0) // direita
    // Parede frontal com abertura de vidro para varanda
    addWall(3.2, wallH, 0.18, -3.4, wallH / 2, 4)
    addWall(3.2, wallH, 0.18, 3.4, wallH / 2, 4)
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.06), mats.glass)
    frontGlass.position.set(0, 1.1, 4)
    scene.add(frontGlass)

    // Divisórias internas
    addWall(0.15, wallH, 4.2, -0.5, wallH / 2, -1.9) // separa suíte
    addWall(4.5, wallH, 0.15, -2.75, wallH / 2, 0.2) // frente da suíte (com vão de porta)

    // Mobília: Sala de Estar
    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.95), mats.sofa)
    sofaBase.position.set(-2.2, 0.28, 2.2)
    sofaBase.castShadow = true
    scene.add(sofaBase)

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 0.22), mats.sofa)
    sofaBack.position.set(-2.2, 0.62, 2.58)
    sofaBack.castShadow = true
    scene.add(sofaBack)

    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.7), mats.wood)
    coffeeTable.position.set(-2.2, 0.21, 1.0)
    coffeeTable.castShadow = true
    scene.add(coffeeTable)

    const rug = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.03, 2.0), mats.accent)
    rug.position.set(-2.2, 0.07, 1.5)
    rug.receiveShadow = true
    scene.add(rug)

    // Mobília: Cozinha & Jantar
    const island = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 0.9), mats.wood)
    island.position.set(2.4, 0.5, -2.2)
    island.castShadow = true
    scene.add(island)

    const diningTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.75, 1.0), mats.wood)
    diningTable.position.set(2.4, 0.43, 0.8)
    diningTable.castShadow = true
    scene.add(diningTable)

    // Mobília: Suíte Principal
    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 2.2), mats.wood)
    bedFrame.position.set(-3.0, 0.23, -2.4)
    bedFrame.castShadow = true
    scene.add(bedFrame)

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.25, 2.0), mats.bedding)
    mattress.position.set(-3.0, 0.5, -2.35)
    mattress.castShadow = true
    scene.add(mattress)

    // Deck / Varanda frontal
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.1, 2.2), mats.wood)
    deck.position.set(0, 0.02, 5.2)
    deck.receiveShadow = true
    scene.add(deck)

    // Controle por teclado em 1ª pessoa (WASD / Setas)
    const keys = keysRef.current
    const onKeyDown = (e) => {
      if (viewModeRef.current !== 'firstperson' || tourStateRef.current.active || e.target.closest('button, a, input, select, textarea')) return
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        keys[e.key.toLowerCase()] = true
      }
    }
    const onKeyUp = (e) => { keys[e.key.toLowerCase()] = false }
    const clearKeys = () => { Object.keys(keys).forEach(key => { keys[key] = false }) }
    window.addEventListener('blur', clearKeys)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    const onResize = () => {
      if (!container) return
      const w = container.clientWidth
      const h = container.clientHeight
      if (!w || !h) return
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container)

    let animId
    const clock = new THREE.Clock()

    const animate = () => {
      animId = requestAnimationFrame(animate)
      const elapsed = clock.getDelta()
      const delta = Math.min(elapsed, 0.05)
      if (viewModeRef.current !== 'firstperson' || tourStateRef.current.active) clearKeys()

      // Movimento WASD suave
      const moveSpeed = 3.2 * delta
      const forward = new THREE.Vector3()
      camera.getWorldDirection(forward)
      forward.y = 0
      forward.normalize()
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0))

      if (keys['w'] || keys['arrowup']) {
        camera.position.addScaledVector(forward, moveSpeed)
        controls.target.addScaledVector(forward, moveSpeed)
      }
      if (keys['s'] || keys['arrowdown']) {
        camera.position.addScaledVector(forward, -moveSpeed)
        controls.target.addScaledVector(forward, -moveSpeed)
      }
      if (keys['a'] || keys['arrowleft']) {
        camera.position.addScaledVector(right, -moveSpeed)
        controls.target.addScaledVector(right, -moveSpeed)
      }
      if (keys['d'] || keys['arrowright']) {
        camera.position.addScaledVector(right, moveSpeed)
        controls.target.addScaledVector(right, moveSpeed)
      }

      // Tour guiado automático
      if (tourStateRef.current.active) {
        tourStateRef.current.progress += elapsed * 0.25
        if (tourStateRef.current.progress >= 1) {
          tourStateRef.current.progress = 0
          tourStateRef.current.step += 1
          if (tourStateRef.current.step >= tourStops.length) {
            tourStateRef.current.active = false
            setTourPlaying(false)
            setViewMode('dollhouse')
            viewModeRef.current = 'dollhouse'
            controls.enabled = true
            controls.minDistance = 2
            camera.position.set(11, 10, 11)
            controls.target.set(0, 0, 0)
            setTourCaption({ room: 'Tour concluído', detail: 'Vista geral da maquete ilustrativa' })
            controls.update()
            renderer.render(scene, camera)
            return
          }
          const nextStop = tourStops[tourStateRef.current.step]
          setTourCaption({ room: nextStop.room, detail: nextStop.detail })
        }
        const stop = tourStops[tourStateRef.current.step]
        camera.position.lerp(new THREE.Vector3(...stop.pos), 0.04)
        controls.target.lerp(new THREE.Vector3(...stop.target), 0.05)
      }

      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('blur', clearKeys)
      resizeObserver.disconnect()
      controls.dispose()
      scene.traverse(object => object.geometry?.dispose())
      renderer.dispose()
      Object.values(mats).forEach((m) => m.dispose())
      renderer.domElement.remove()
    }
  }, [tourStops])

  // Atualiza estilo de decoração sem recriar a cena
  useEffect(() => {
    const st = STYLES[styleKey]
    const mats = materialsRef.current
    if (!st || !mats.wall) return
    mats.wall.color.setHex(st.wall)
    mats.floor.color.setHex(st.floor)
    mats.wood.color.setHex(st.wood)
    mats.sofa.color.setHex(st.sofa)
    mats.accent.color.setHex(st.accent)
    mats.bedding.color.setHex(st.bedding)
  }, [styleKey])

  // Atualiza horário / iluminação sem recriar a cena
  useEffect(() => {
    const light = LIGHTING[timeKey]
    const scene = sceneRef.current
    const { ambient, sun, lamp1, lamp2 } = lightsRef.current
    if (!light || !scene || !ambient) return
    scene.background.setHex(light.sky)
    ambient.color.setHex(light.ambient)
    ambient.intensity = light.ambientInt
    sun.color.setHex(light.sunColor)
    sun.intensity = light.sunInt
    sun.position.set(...light.sunPos)
    lamp1.intensity = light.lampInt
    lamp2.intensity = light.lampInt
  }, [timeKey])

  const switchCameraMode = (mode) => {
    setTourPlaying(false)
    tourStateRef.current.active = false
    setViewMode(mode)
    viewModeRef.current = mode
    if (!cameraRef.current || !controlsRef.current) return
    controlsRef.current.enabled = true
    controlsRef.current.minDistance = mode === 'firstperson' ? 0.1 : 2
    if (mode === 'firstperson') {
      cameraRef.current.position.set(0, 1.65, 3.2)
      controlsRef.current.target.set(-1.5, 1.4, 0)
      setTourCaption({
        room: 'Modo 1ª Pessoa',
        detail: 'Use o mouse/toque para olhar ao redor e WASD ou setas para caminhar',
      })
    } else {
      cameraRef.current.position.set(11, 10, 11)
      controlsRef.current.target.set(0, 0, 0)
      setTourCaption({
        room: 'Vista Geral (Casa de Bonecas)',
        detail: `${area} m² · Arraste para girar ou dê zoom com o scroll`,
      })
    }
  }

  const toggleTour = () => {
    const next = !tourPlaying
    setTourPlaying(next)
    tourStateRef.current.active = next
    tourStateRef.current.step = 0
    tourStateRef.current.progress = 0
    if (controlsRef.current) {
      controlsRef.current.enabled = !next
      controlsRef.current.minDistance = next ? 0.1 : 2
    }
    if (!next) switchCameraMode('dollhouse')
    if (next) {
      setTourCaption({ room: tourStops[0].room, detail: tourStops[0].detail })
    }
  }

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="tour-title" tabIndex={-1} className="fixed inset-0 z-50 bg-navy-950/90 backdrop-blur-md flex flex-col overflow-y-auto">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-navy-900/95 border-b border-white/10 text-white">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gold-400 flex items-center gap-1.5">
            <Sparkles size={13} />
            Maquete & Tour 3D Interativo
          </span>
          <h2 id="tour-title" className="font-serif text-lg font-bold leading-tight">
            {property?.title || 'Imóvel Viva Belle'}
          </h2>
          <p className="text-xs text-white/75 mt-1">Maquete ilustrativa. Não representa a planta ou as medidas reais deste imóvel.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleTour}
            className="px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-semibold text-xs flex items-center gap-1.5 transition active:scale-95"
          >
            {tourPlaying ? <Pause size={15} /> : <Play size={15} />}
            {tourPlaying ? 'Pausar Tour' : 'Iniciar Tour Guiado'}
          </button>

          <button
            type="button"
            onClick={() => switchCameraMode(viewMode === 'dollhouse' ? 'firstperson' : 'dollhouse')}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1.5 transition"
          >
            {viewMode === 'dollhouse' ? <Eye size={15} /> : <Box size={15} />}
            {viewMode === 'dollhouse' ? '1ª Pessoa' : 'Casa de Bonecas'}
          </button>

          <button
            type="button"
            onClick={() => switchCameraMode('dollhouse')}
            title="Resetar câmera"
            aria-label="Resetar câmera"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
          >
            <RotateCcw size={15} />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Tour 3D"
            className="p-2 rounded-xl bg-white/10 hover:bg-red-500/80 text-white transition"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Área 3D */}
      <div className="relative flex-1 min-h-[430px] w-full overflow-hidden">
        <div ref={mountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />
        {renderError && <p role="alert" className="absolute inset-0 flex items-center justify-center p-8 text-white bg-navy-950">Seu navegador não conseguiu iniciar o Tour 3D. Tente um navegador com WebGL habilitado.</p>}
        {viewMode === 'firstperson' && !tourPlaying && (
          <div className="absolute right-4 top-32 grid grid-cols-3 gap-1 text-white" aria-label="Controles para caminhar">
            {[['a', '←', 'Caminhar para esquerda'], ['w', '↑', 'Caminhar para frente'], ['d', '→', 'Caminhar para direita'], ['s', '↓', 'Caminhar para trás']].map(([key, symbol, label]) => (
              <button key={key} aria-label={label} className="h-11 w-11 rounded-lg bg-navy-950/80 touch-none" onPointerDown={event => { event.currentTarget.setPointerCapture(event.pointerId); keysRef.current[key] = true }} onPointerUp={() => { keysRef.current[key] = false }} onPointerCancel={() => { keysRef.current[key] = false }} onLostPointerCapture={() => { keysRef.current[key] = false }} onKeyDown={event => { if (['Enter', ' '].includes(event.key)) keysRef.current[key] = true }} onKeyUp={() => { keysRef.current[key] = false }}>{symbol}</button>
            ))}
          </div>
        )}

        {/* Legenda flutuante do cômodo */}
        <div className="absolute top-4 left-4 max-w-sm bg-navy-950/80 backdrop-blur-md border border-white/15 rounded-2xl px-4 py-3 text-white shadow-xl pointer-events-none">
          <p className="text-xs font-semibold text-gold-400">{tourCaption.room}</p>
          <p className="text-xs text-white/80 mt-0.5">{tourCaption.detail}</p>
        </div>

        {/* Painel inferior de Estilo e Iluminação */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[94%] max-w-2xl bg-navy-950/85 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-white shadow-2xl">
          {/* Seletor de Estilo */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-white/60 mr-1">Estilo:</span>
            {Object.entries(STYLES).map(([k, v]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStyleKey(k)}
                aria-pressed={styleKey === k}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition ${
                  styleKey === k
                    ? 'bg-gold-500 text-navy-950 font-semibold'
                    : 'bg-white/10 hover:bg-white/20 text-white/85'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Seletor de Horário */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-white/60 mr-1">Luz:</span>
            {Object.entries(LIGHTING).map(([k, v]) => {
              const Icon = k === 'manha' ? Sun : k === 'pordosol' ? Sunset : Moon
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTimeKey(k)}
                  aria-pressed={timeKey === k}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition ${
                    timeKey === k
                      ? 'bg-white text-navy-950 font-semibold'
                      : 'bg-white/10 hover:bg-white/20 text-white/85'
                  }`}
                >
                  <Icon size={13} />
                  {v.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
