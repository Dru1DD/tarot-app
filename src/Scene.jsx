import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Sparkles, Stars } from '@react-three/drei'
import * as THREE from 'three'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const STEP = reduced ? 0 : 1.6 // секунд на одну карту
const FLY = reduced ? 0.01 : 1.5
export const DEAL_MS = (STEP * 2 + FLY) * 1000

const DECK = new THREE.Vector3(2, 0.25, -1.1)
const SLOTS = [-1.45, 0, 1.45].map((x) => new THREE.Vector3(x, 0.08, 0.75))
const clamp = THREE.MathUtils.clamp
const smooth = (t) => t * t * (3 - 2 * t)
const UP = new THREE.Vector3(0, 1, 0)
const RIGHT_SHOULDER = new THREE.Vector3(0.45, 0.9, -2.3)
const LEFT_SHOULDER = new THREE.Vector3(-0.45, 0.9, -2.3)
const LEFT_HAND = new THREE.Vector3(-1.6, 0.9, -1.1)

// растягивает цилиндр единичной длины от плеча до кисти
function stretch(arm, from, to) {
  const dir = to.clone().sub(from)
  arm.position.copy(from).addScaledVector(dir, 0.5)
  arm.scale.y = dir.length()
  arm.quaternion.setFromUnitVectors(UP, dir.normalize())
}

function cardTexture(card) {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 540
  const g = canvas.getContext('2d')
  g.fillStyle = card ? '#f3e6c4' : '#2a1454'
  g.fillRect(0, 0, 320, 540)
  g.strokeStyle = '#c9a24b'
  g.lineWidth = 10
  g.strokeRect(14, 14, 292, 512)
  g.lineWidth = 3
  g.strokeRect(30, 30, 260, 480)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = card ? '#2a1454' : '#e8c56b'
  if (card) {
    g.font = 'bold 38px Georgia, serif'
    g.fillText(String(card.numeral), 160, 72)
    g.font = '150px serif'
    g.fillText(card.icon, 160, 260)
    g.font = 'bold 30px Georgia, serif'
    card.name.split(' ').forEach((word, i) => g.fillText(word, 160, 430 + i * 36))
  } else {
    g.font = '200px serif'
    g.fillText('✶', 160, 270)
    g.font = '48px serif'
    for (const [x, y] of [[80, 80], [240, 80], [80, 460], [240, 460]]) g.fillText('☾', x, y)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// грани box: +x, -x, +y (лицо), -y (рубашка), +z, -z
function CardMesh({ face, back }) {
  return (
    <mesh castShadow>
      <boxGeometry args={[1.05, 0.025, 1.75]} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <meshStandardMaterial
          key={i}
          attach={`material-${i}`}
          map={i === 2 ? face : i === 3 ? back : null}
          color={i === 2 || i === 3 ? '#ffffff' : '#c9a24b'}
          roughness={0.6}
        />
      ))}
    </mesh>
  )
}

// time — секунды с начала расклада, общие для карт и мага
function Card({ card, index, back, time }) {
  const ref = useRef()
  const face = useMemo(() => cardTexture(card), [card])
  useFrame(() => {
    const t = clamp((time.current - index * STEP) / FLY, 0, 1)
    const fly = smooth(clamp(t / 0.65, 0, 1))
    const flip = smooth(clamp((t - 0.6) / 0.4, 0, 1))
    const o = ref.current
    o.visible = t > 0
    o.position.lerpVectors(DECK, SLOTS[index], fly)
    o.position.y += Math.sin(Math.PI * fly) * 1.4 + Math.sin(Math.PI * flip) * 0.6
    o.rotation.set(0, (card.reversed ? Math.PI : 0) + (1 - fly) * Math.PI * 2, Math.PI * (1 - flip))
  })
  return (
    <group ref={ref} visible={false}>
      <CardMesh face={face} back={back} />
    </group>
  )
}

function Mage({ time }) {
  const head = useRef()
  const hand = useRef()
  const orb = useRef()
  const rightArm = useRef()
  const leftArm = useRef()
  const target = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock }) => {
    const e = clock.elapsedTime
    const i = Math.floor(time.current / (STEP || 1))
    const dealing = !reduced && i >= 0 && i < 3 && time.current < STEP * 2 + FLY
    if (dealing) {
      const reach = Math.sin(Math.PI * clamp((time.current - i * STEP) / FLY, 0, 1))
      target.set(DECK.x - 0.2, 0.55, DECK.z).lerp(SLOTS[i], reach * 0.55)
      target.y += reach * 0.8
    } else target.set(1.15, 0.45 + Math.sin(e * 1.5) * 0.05, -1.1)
    hand.current.position.lerp(target, 0.15)
    stretch(rightArm.current, RIGHT_SHOULDER, hand.current.position)
    stretch(leftArm.current, LEFT_SHOULDER, LEFT_HAND)
    head.current.rotation.x = Math.sin(e * 0.9) * 0.05 + (dealing ? 0.2 : 0)
    head.current.rotation.y = dealing ? (SLOTS[i].x || 0) * 0.15 : Math.sin(e * 0.4) * 0.15
    orb.current.emissiveIntensity = 1.5 + Math.sin(e * 3) * 0.5
  })

  const robe = <meshStandardMaterial color="#3b1d7a" roughness={0.8} />
  const skin = <meshStandardMaterial color="#e2b08c" roughness={0.7} />
  return (
    <>
      <group position={[0, 0, -2.3]}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <coneGeometry args={[1.25, 2.8, 32]} />
          {robe}
        </mesh>
        <group ref={head} position={[0, 1.75, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.42, 32, 32]} />
            {skin}
          </mesh>
          {[-0.15, 0.15].map((x) => (
            <mesh key={x} position={[x, 0.07, 0.39]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshStandardMaterial color="#9ff" emissive="#5ff" emissiveIntensity={2} />
            </mesh>
          ))}
          <mesh position={[0, -0.55, 0.28]} rotation={[Math.PI - 0.25, 0, 0]} castShadow>
            <coneGeometry args={[0.34, 0.95, 24]} />
            <meshStandardMaterial color="#e8e6f0" roughness={1} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.8, 0.8, 0.07, 32]} />
            {robe}
          </mesh>
          <mesh position={[0, 0.95, 0]} rotation={[0, 0, 0.12]} castShadow>
            <coneGeometry args={[0.46, 1.3, 32]} />
            {robe}
          </mesh>
          <mesh position={[0, 0.72, 0.36]}>
            <octahedronGeometry args={[0.11]} />
            <meshStandardMaterial color="#ffd766" emissive="#e8a800" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </group>

      {[rightArm, leftArm].map((arm, i) => (
        <mesh key={i} ref={arm} castShadow>
          <cylinderGeometry args={[0.24, 0.17, 1, 24]} />
          {robe}
        </mesh>
      ))}
      {/* правая рука тянет карты */}
      <mesh ref={hand} position={[1.15, 0.45, -1.1]} castShadow>
        <sphereGeometry args={[0.2, 24, 24]} />
        {skin}
      </mesh>
      {/* левая рука над хрустальным шаром */}
      <mesh position={LEFT_HAND} castShadow>
        <sphereGeometry args={[0.2, 24, 24]} />
        {skin}
      </mesh>
      <group position={[-1.8, 0.4, -0.75]}>
        <mesh>
          <sphereGeometry args={[0.38, 32, 32]} />
          <meshStandardMaterial ref={orb} color="#7ae" emissive="#46f" transparent opacity={0.85} />
        </mesh>
        <pointLight color="#68f" intensity={4} distance={4} />
      </group>
    </>
  )
}

function Table() {
  return (
    <group>
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[3.1, 3.1, 0.3, 64]} />
        <meshStandardMaterial color="#4a1538" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.1, 0.09, 16, 96]} />
        <meshStandardMaterial color="#c9a24b" metalness={0.7} roughness={0.35} />
      </mesh>
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, 0.25, -0.3]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.09, 0.11, 0.6, 16]} />
            <meshStandardMaterial color="#f1e7d0" />
          </mesh>
          <mesh position={[0, 0.42, 0]} scale={[1, 1.8, 1]}>
            <sphereGeometry args={[0.07, 16, 16]} />
            <meshStandardMaterial color="#fc6" emissive="#f90" emissiveIntensity={3} />
          </mesh>
          <pointLight position={[0, 0.6, 0]} color="#ffa040" intensity={5} distance={6} />
        </group>
      ))}
    </group>
  )
}

function World({ cards, dealId }) {
  const time = useRef(-1)
  const lastDeal = useRef(0)
  const back = useMemo(() => cardTexture(null), [])
  const { camera, size } = useThree()

  useFrame((_, delta) => {
    if (lastDeal.current !== dealId) {
      lastDeal.current = dealId
      time.current = 0
    } else if (time.current >= 0) time.current += delta
    // на узких экранах отъезжаем, чтобы стол помещался
    const k = Math.max(1, 1.35 / (size.width / size.height))
    camera.position.set(0, 4.6 * k, 6 * k)
    camera.lookAt(0, 0.7, -0.4)
  })

  return (
    <>
      <ambientLight intensity={0.7} color="#b9a8ff" />
      <directionalLight position={[3, 6, 4]} intensity={1.6} castShadow />
      <Stars radius={40} depth={20} count={1500} factor={3} fade />
      <Sparkles count={60} scale={[7, 3, 5]} position={[0, 1.5, 0]} size={3} color="#e8c56b" />
      <Table />
      <Mage time={time} />
      <group position={DECK}>
        {[0, 1, 2, 3, 4].map((i) => (
          <group key={i} position={[0, -0.2 + i * 0.03, 0]} rotation={[0, i * 0.03, Math.PI]}>
            <CardMesh face={back} back={back} />
          </group>
        ))}
      </group>
      {cards.map((card, i) => (
        <Card key={`${dealId}-${i}`} card={card} index={i} back={back} time={time} />
      ))}
    </>
  )
}

export default function Scene(props) {
  return (
    <Canvas shadows dpr={[1, 2]} camera={{ fov: 45 }}>
      <World {...props} />
    </Canvas>
  )
}
