import { useRef, useMemo, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text } from '@react-three/drei'
import * as THREE from 'three'
import type { DataRow } from '../data/dataset'
import {
  COLUMNS,
  COLUMN_LABELS,
  getMissingCells,
  findDuplicateIndices,
  findOutlierIndicesIQR,
  getTypeIssues,
} from '../data/dataset'

const DISPLAY_COLS = COLUMNS.filter(c => c !== 'id')
const CELL_W = 1.2
const CELL_D = 0.65
const CELL_H = 0.22
const GAP = 0.08
const STEP_X = CELL_W + GAP
const STEP_Z = CELL_D + GAP
const LERP = 8

const C = {
  clean:   new THREE.Color('#3a5a2a'),
  missing: new THREE.Color('#c75d4a'),
  dupe:    new THREE.Color('#c4854d'),
  outlier: new THREE.Color('#c4a84d'),
  type:    new THREE.Color('#9a7bbf'),
  fixed:   new THREE.Color('#5a8aad'),
  norm:    new THREE.Color('#5a8a4e'),
  bg:      new THREE.Color('#1e2818'),
  gone:    new THREE.Color('#111111'),
}

const _t = new THREE.Color()

interface CT {
  color: THREE.Color
  em: number
  sx: number
  sy: number
  sz: number
  op: number
  py: number
}

interface Prob {
  missing: Set<string>
  dupeRows: Set<number>
  dupeSecond: Set<number>
  outlierRows: Set<number>
  typeIssues: Map<string, string>
}

function getProb(data: DataRow[]): Prob {
  const missing = getMissingCells(data)
  const dupeRows = findDuplicateIndices(data)
  const seen = new Map<string, number>()
  const dupeSecond = new Set<number>()
  for (let i = 0; i < data.length; i++) {
    const k = JSON.stringify({ n: data[i].name, a: data[i].age, d: data[i].department, e: data[i].email })
    if (seen.has(k)) dupeSecond.add(i)
    else seen.set(k, i)
  }
  const outlierRows = new Set<number>()
  for (const col of ['salary', 'rating'] as const) {
    try { findOutlierIndicesIQR(data, col).forEach(i => outlierRows.add(i)) } catch { /* skip */ }
  }
  const typeIssues = getTypeIssues(data)
  return { missing, dupeRows, dupeSecond, outlierRows, typeIssues }
}

function clamp01(v: number) { return v < 0 ? 0 : v > 1 ? 1 : v }

function setTargets(
  tgt: CT[], stage: number, p: number, time: number,
  data: DataRow[], pr: Prob,
) {
  let i = 0
  for (let r = 0; r < data.length; r++) {
    for (let c = 0; c < DISPLAY_COLS.length; c++) {
      const ct = tgt[i]
      if (!ct) { i++; continue }
      const col = DISPLAY_COLS[c]
      const val = data[r][col as keyof DataRow]
      const nil = val === null || val === undefined
      const ck = `${r}-${col}`

      ct.color.copy(C.bg); ct.em = 0.03; ct.sx = 1; ct.sy = 1; ct.sz = 1; ct.op = 1; ct.py = CELL_H / 2

      if (stage === 1) {
        const d = (r * 7 + c) * 0.008
        const e = clamp01((p - d) / 0.15)
        ct.sx = e; ct.sy = e; ct.sz = e; ct.op = e
        ct.py = CELL_H / 2 + (1 - e) * 1.5
        if (e > 0.5) {
          if (nil) { ct.color.copy(C.missing); ct.em = 0.3 + Math.sin(time * 4 + r * 0.5) * 0.15 }
          else if (pr.dupeRows.has(r)) { ct.color.copy(C.dupe); ct.em = 0.2 + Math.sin(time * 3 + r) * 0.1 }
          else if (pr.outlierRows.has(r) && (col === 'salary' || col === 'rating')) { ct.color.copy(C.outlier); ct.em = 0.25; ct.sy = e * 1.4 }
          else if (pr.typeIssues.has(ck)) { ct.color.copy(C.type); ct.em = 0.2 }
          else { ct.color.copy(C.clean); ct.em = 0.06 }
        }
      } else if (stage === 2) {
        if (nil) {
          if (p < 0.3) {
            const pulse = Math.sin(time * 6 + r + c) * 0.5 + 0.5
            ct.color.copy(C.missing); ct.em = 0.2 + pulse * 0.4; ct.sy = 1 + pulse * 0.3
          } else if (p < 0.7) {
            const f = (p - 0.3) / 0.4
            ct.color.lerpColors(C.missing, C.fixed, f)
            ct.em = 0.4 * (1 - f) + 0.15
            ct.sx = 0.3 + f * 0.7; ct.sy = 0.3 + f * 0.7; ct.sz = 0.3 + f * 0.7
            ct.py = CELL_H / 2 + (1 - f) * 0.4
          } else { ct.color.copy(C.fixed); ct.em = 0.15 }
        } else { ct.color.copy(C.clean); ct.em = 0.06 }
      } else if (stage === 3) {
        if (pr.dupeRows.has(r)) {
          const sec = pr.dupeSecond.has(r)
          if (p < 0.3) {
            const pulse = Math.sin(time * 4 + r * 2) * 0.5 + 0.5
            ct.color.copy(C.dupe); ct.em = 0.2 + pulse * 0.3
          } else if (p < 0.7 && sec) {
            const f = (p - 0.3) / 0.4
            ct.color.lerpColors(C.dupe, C.gone, f)
            ct.sx = 1 - f * 0.7; ct.sy = 1 - f; ct.sz = 1 - f * 0.7
            ct.op = 1 - f; ct.py = CELL_H / 2 + f * 1.5
          } else if (sec) {
            ct.op = 0; ct.sx = 0; ct.sy = 0; ct.sz = 0
          } else {
            ct.color.copy(p >= 0.3 ? C.clean : C.dupe); ct.em = p >= 0.3 ? 0.08 : 0.3
          }
        } else { ct.color.copy(C.clean); ct.em = 0.06 }
      } else if (stage === 4) {
        const isO = pr.outlierRows.has(r) && (col === 'salary' || col === 'rating')
        if (isO) {
          if (p < 0.3) {
            const pulse = Math.sin(time * 5 + r) * 0.5 + 0.5
            ct.color.copy(C.outlier); ct.em = 0.3 + pulse * 0.3
            ct.sy = 1.5 + pulse * 0.5; ct.py = CELL_H / 2 * ct.sy
          } else if (p < 0.7) {
            const f = (p - 0.3) / 0.4
            ct.color.lerpColors(C.outlier, C.fixed, f)
            ct.sy = 2 * (1 - f) + 1 * f; ct.em = 0.3 * (1 - f) + 0.15
            ct.py = CELL_H / 2 * ct.sy
          } else { ct.color.copy(C.fixed); ct.em = 0.15 }
        } else { ct.color.copy(C.clean); ct.em = 0.06 }
      } else if (stage === 5) {
        if (pr.typeIssues.has(ck)) {
          if (p < 0.3) {
            ct.color.copy(C.type); ct.em = 0.3 + Math.sin(time * 4) * 0.15
            ct.py = CELL_H / 2 + Math.sin(time * 8 + c * 3) * 0.08
          } else if (p < 0.7) {
            const f = (p - 0.3) / 0.4
            ct.color.lerpColors(C.type, C.fixed, f)
            ct.em = 0.3 * (1 - f) + 0.15
            ct.sx = 0.8 + f * 0.2; ct.sz = 0.8 + f * 0.2
            ct.py = CELL_H / 2 + (1 - f) * Math.sin(time * 10 + c) * 0.04
          } else { ct.color.copy(C.fixed); ct.em = 0.15 }
        } else { ct.color.copy(C.clean); ct.em = 0.06 }
      } else if (stage === 6) {
        const isNum = (col === 'salary' || col === 'age' || col === 'rating') && val !== null
        if (isNum) {
          const v = Number(val)
          const origH = col === 'salary' ? v / 50000 : col === 'age' ? v / 20 : v / 2
          if (p < 0.3) {
            ct.sy = Math.max(0.3, Math.min(3, origH))
            ct.color.copy(C.norm); ct.em = 0.15; ct.py = CELL_H / 2 * ct.sy
          } else if (p < 0.7) {
            const f = (p - 0.3) / 0.4
            ct.sy = Math.max(0.3, Math.min(3, origH * (1 - f) + 1 * f))
            ct.color.lerpColors(C.norm, C.fixed, f); ct.em = 0.15 + f * 0.1
            ct.py = CELL_H / 2 * ct.sy
          } else { ct.color.copy(C.fixed); ct.em = 0.2 }
        } else { ct.color.copy(C.clean); ct.em = 0.06 }
      } else if (stage === 7) {
        const d = (r + c) * 0.01
        const e = clamp01((p - d) / 0.3)
        ct.color.lerpColors(C.bg, C.clean, e)
        ct.em = 0.08 + e * 0.2 + Math.sin(time * 2 + r * 0.3 + c * 0.5) * 0.1 * e
        ct.sy = 1 + Math.sin(time * 1.5 + r * 0.4 + c * 0.6) * 0.12 * e
        ct.py = CELL_H / 2 * ct.sy
      }

      i++
    }
  }
}

interface SceneProps {
  stage: number
  playing: boolean
  speed: number
  data: DataRow[]
  onComplete: () => void
  onProgress: (p: number) => void
}

function Scene({ stage, playing, speed, data, onComplete, onProgress }: SceneProps) {
  const progressRef = useRef(0)
  const timeRef = useRef(0)
  const doneRef = useRef(false)
  const lastNotify = useRef(0)
  const cellCount = data.length * DISPLAY_COLS.length
  const cellRefs = useRef<(THREE.Mesh | null)[]>([])
  const beamRef = useRef<THREE.Mesh>(null)

  const problems = useMemo(() => getProb(data), [data])
  const rows = data.length

  const targets = useRef<CT[]>([])
  useEffect(() => {
    while (targets.current.length < cellCount) {
      targets.current.push({ color: new THREE.Color(), em: 0, sx: 1, sy: 1, sz: 1, op: 1, py: CELL_H / 2 })
    }
  }, [cellCount])

  useEffect(() => {
    progressRef.current = 0
    doneRef.current = false
    timeRef.current = 0
  }, [stage])

  const gridDepth = rows * STEP_Z - GAP

  useFrame((_state, delta) => {
    timeRef.current += delta

    if (playing && !doneRef.current) {
      progressRef.current = Math.min(1, progressRef.current + delta * speed * 0.4)
      const now = performance.now()
      if (now - lastNotify.current > 50) {
        onProgress(progressRef.current)
        lastNotify.current = now
      }
      if (progressRef.current >= 1) {
        doneRef.current = true
        onProgress(1)
        onComplete()
      }
    }

    setTargets(targets.current, stage, progressRef.current, timeRef.current, data, problems)

    const dt = Math.min(1, delta * LERP)
    for (let i = 0; i < cellCount; i++) {
      const mesh = cellRefs.current[i]
      const ct = targets.current[i]
      if (!mesh || !ct) continue
      const mat = mesh.material as THREE.MeshStandardMaterial
      _t.copy(ct.color)
      mat.color.lerp(_t, dt)
      mat.emissive.lerp(_t, dt)
      mat.emissiveIntensity += (ct.em - mat.emissiveIntensity) * dt
      mat.opacity += (ct.op - mat.opacity) * dt
      mesh.scale.x += (ct.sx - mesh.scale.x) * dt
      mesh.scale.y += (ct.sy - mesh.scale.y) * dt
      mesh.scale.z += (ct.sz - mesh.scale.z) * dt
      mesh.position.y += (ct.py - mesh.position.y) * dt
    }

    if (beamRef.current) {
      const bp = Math.min(1, progressRef.current / 0.3)
      beamRef.current.position.z = -gridDepth / 2 + bp * gridDepth
      const bmat = beamRef.current.material as THREE.MeshBasicMaterial
      const show = progressRef.current > 0.01 && progressRef.current < 0.35
      bmat.opacity += ((show ? 0.35 * Math.sin(bp * Math.PI) : 0) - bmat.opacity) * dt
    }
  })

  const cellPositions = useMemo(() => {
    const pos: [number, number, number][] = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < DISPLAY_COLS.length; c++) {
        pos.push([
          (c - (DISPLAY_COLS.length - 1) / 2) * STEP_X,
          CELL_H / 2,
          (r - (rows - 1) / 2) * STEP_Z,
        ])
      }
    }
    return pos
  }, [rows])

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[8, 12, 5]} intensity={0.8} color="#f5f0e0" />
      <pointLight position={[-5, 8, -5]} intensity={0.4} color="#7c9a5e" />

      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0d0f0a" metalness={0.6} roughness={0.9} />
      </mesh>
      <gridHelper args={[40, 40, '#1a2210', '#121710']} />

      {DISPLAY_COLS.map((col, ci) => (
        <Text
          key={col}
          position={[
            (ci - (DISPLAY_COLS.length - 1) / 2) * STEP_X,
            CELL_H + 0.4,
            -(rows - 1) / 2 * STEP_Z - STEP_Z * 0.9,
          ]}
          fontSize={0.2}
          color="#7c9a5e"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.05}
        >
          {COLUMN_LABELS[col as keyof typeof COLUMN_LABELS]}
        </Text>
      ))}

      {Array.from({ length: rows }, (_, r) => (
        <Text
          key={`r${r}`}
          position={[
            -(DISPLAY_COLS.length - 1) / 2 * STEP_X - STEP_X * 0.7,
            CELL_H / 2,
            (r - (rows - 1) / 2) * STEP_Z,
          ]}
          fontSize={0.15}
          color="#3a4a2e"
          anchorX="center"
          anchorY="middle"
        >
          {String(r + 1)}
        </Text>
      ))}

      {cellPositions.map((pos, i) => (
        <mesh key={i} ref={el => { cellRefs.current[i] = el }} position={pos}>
          <boxGeometry args={[CELL_W - GAP * 0.5, CELL_H, CELL_D - GAP * 0.5]} />
          <meshStandardMaterial
            color="#1e2818"
            emissive="#1e2818"
            emissiveIntensity={0.03}
            metalness={0.3}
            roughness={0.6}
            transparent
            opacity={1}
          />
        </mesh>
      ))}

      <mesh ref={beamRef} position={[0, CELL_H + 0.15, 0]}>
        <boxGeometry args={[DISPLAY_COLS.length * STEP_X + 0.5, 0.02, 0.25]} />
        <meshBasicMaterial color="#7c9a5e" transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>

      <OrbitControls
        makeDefault
        enablePan
        enableZoom
        enableRotate
        minDistance={5}
        maxDistance={30}
        maxPolarAngle={Math.PI / 2.2}
        target={[0, 0, 0]}
      />
    </>
  )
}

interface SimCanvasProps {
  stage: number
  playing: boolean
  speed: number
  data: DataRow[]
  onComplete: () => void
  onProgress: (p: number) => void
}

export default function SimCanvas({ stage, playing, speed, data, onComplete, onProgress }: SimCanvasProps) {
  return (
    <Canvas
      camera={{ position: [10, 7, 10], fov: 50, near: 0.1, far: 100 }}
      style={{ width: '100%', height: '100%' }}
      gl={{ antialias: true, alpha: true }}
      dpr={[1, 2]}
    >
      <color attach="background" args={['#0a0c08']} />
      <fog attach="fog" args={['#0a0c08', 15, 35]} />
      <Scene
        stage={stage}
        playing={playing}
        speed={speed}
        data={data}
        onComplete={onComplete}
        onProgress={onProgress}
      />
    </Canvas>
  )
}
