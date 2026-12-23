import { Fragment, useId } from 'react'
import { foldRegion, fullSheet, type Region } from '../domain/spatialGlyphs'
import type { CubeSymbol, Fold, SpatialFill, SpatialGlyph, SpatialVisualSpec } from '../domain/types'

const INK = '#1f2a24'
const CENTER = 50

type Point = [number, number]

const arrowPoints: Point[] = [[50, 8], [82, 44], [62, 44], [62, 92], [38, 92], [38, 44], [18, 44]]
const flagPoints: Point[] = [[28, 10], [84, 30], [38, 50], [38, 90], [28, 90]]
const ellPoints: Point[] = [[30, 12], [54, 12], [54, 64], [80, 64], [80, 88], [30, 88]]
const orientedPoints = { arrow: arrowPoints, flag: flagPoints, ell: ellPoints }

// Mirroring (left-right) is applied first, then the clockwise rotation.
function orient(points: Point[], degrees: number, mirror: boolean): Point[] {
  const flipped: Point[] = mirror ? points.map(([x, y]) => [2 * CENTER - x, y]) : points
  const radians = (degrees * Math.PI) / 180
  const cos = Math.round(Math.cos(radians))
  const sin = Math.round(Math.sin(radians))
  return flipped.map(([x, y]) => [
    CENTER + (x - CENTER) * cos - (y - CENTER) * sin,
    CENTER + (x - CENTER) * sin + (y - CENTER) * cos,
  ])
}

function toAttribute(points: Point[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(' ')
}

const segmentLines: Array<[Point, Point]> = [
  [[16, 16], [84, 16]],
  [[84, 16], [84, 84]],
  [[16, 84], [84, 84]],
  [[16, 16], [16, 84]],
  [[16, 50], [84, 50]],
  [[50, 16], [50, 84]],
  [[16, 16], [84, 84]],
  [[16, 84], [84, 16]],
]
const quarterDots: Point[] = [[33, 24], [76, 33], [24, 67], [67, 76]]

const foldArrowColor = '#176b52'

function Paper({ folds, holes }: { folds: Fold[]; holes: number[] }) {
  const regions = folds.reduce((list, fold) => [...list, foldRegion(list[list.length - 1], fold)], [fullSheet])
  const box = ({ top, bottom, left, right }: Region) => ({
    x: 10 + left * 20,
    y: 10 + top * 20,
    width: (right - left + 1) * 20,
    height: (bottom - top + 1) * 20,
  })
  const current = box(regions[regions.length - 1])
  let arrow = null

  if (folds.length > 0 && holes.length === 0) {
    const before = box(regions[regions.length - 2])
    const to: Point = [current.x + current.width / 2, current.y + current.height / 2]
    // The centre of the folded-away half mirrors the centre of the remaining half.
    const from: Point = [2 * (before.x + before.width / 2) - to[0], 2 * (before.y + before.height / 2) - to[1]]
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
    const head = [angle + 2.6, angle - 2.6].map((side): Point => [to[0] + 10 * Math.cos(side), to[1] + 10 * Math.sin(side)])
    arrow = (
      <>
        <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={foldArrowColor} strokeWidth="3.5" />
        <polygon points={toAttribute([to, ...head])} fill={foldArrowColor} />
      </>
    )
  }

  return (
    <>
      <rect x="10" y="10" width="80" height="80" fill="none" stroke="#9aa59d" strokeWidth="1.5" strokeDasharray="4 4" />
      <rect {...current} fill={folds.length > 0 ? '#e7ece6' : '#fff'} stroke={INK} strokeWidth="2.5" />
      {holes.map((hole) => <circle key={hole} cx={20 + (hole % 4) * 20} cy={20 + Math.floor(hole / 4) * 20} r="6" fill={INK} />)}
      {arrow}
    </>
  )
}

// Every symbol looks the same after quarter turns, so only its position on the cube matters.
function CubeMark({ symbol }: { symbol: CubeSymbol }) {
  const stroke = { stroke: INK, strokeWidth: 10, fill: 'none' }

  switch (symbol) {
    case 'dot':
      return <circle cx="50" cy="50" r="28" fill={INK} />
    case 'ring':
      return <circle cx="50" cy="50" r="24" {...stroke} />
    case 'block':
      return <rect x="24" y="24" width="52" height="52" fill={INK} />
    case 'frame':
      return <rect x="28" y="28" width="44" height="44" {...stroke} />
    case 'plus':
      return <path d="M50 18V82M18 50H82" {...stroke} />
    case 'cross':
      return <path d="M27 27L73 73M27 73L73 27" {...stroke} />
  }
}

function Cube({ top, front, right }: { top: CubeSymbol; front: CubeSymbol; right: CubeSymbol }) {
  // Each face maps a 100x100 square onto its parallelogram.
  const faces: Array<[CubeSymbol, string, string]> = [
    [top, 'matrix(0.4 -0.21 0.4 0.21 10 29)', '#fff'],
    [front, 'matrix(0.4 0.21 0 0.44 10 29)', '#e7ece6'],
    [right, 'matrix(0.4 -0.21 0 0.44 50 50)', '#d5ddd4'],
  ]

  return (
    <>
      {faces.map(([symbol, transform, shade]) => (
        <g key={symbol} transform={transform}>
          <rect width="100" height="100" fill={shade} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <CubeMark symbol={symbol} />
        </g>
      ))}
    </>
  )
}

function GlyphShape({ glyph, patternId }: { glyph: SpatialGlyph; patternId: string }) {
  if (glyph.kind === 'lines') {
    return (
      <>
        {glyph.segments.map((segment) => {
          const [[x1, y1], [x2, y2]] = segmentLines[segment]
          return <line key={segment} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        })}
        {glyph.dots.map((dot) => <circle key={dot} cx={quarterDots[dot][0]} cy={quarterDots[dot][1]} r="7" fill={INK} />)}
      </>
    )
  }

  if (glyph.kind === 'paper') {
    return <Paper folds={glyph.folds} holes={glyph.holes} />
  }

  if (glyph.kind === 'net') {
    return (
      <>
        {glyph.faces.map((face) => (
          <g key={face.symbol} transform={`translate(${face.column * 100} ${face.row * 100})`}>
            <rect width="100" height="100" fill="#fff" stroke={INK} strokeWidth="3" />
            <CubeMark symbol={face.symbol} />
          </g>
        ))}
      </>
    )
  }

  if (glyph.kind === 'cube') {
    return <Cube top={glyph.top} front={glyph.front} right={glyph.right} />
  }

  if (glyph.kind === 'symbol') {
    return <CubeMark symbol={glyph.symbol} />
  }

  if (glyph.kind === 'missing') {
    return (
      <>
        <rect x="14" y="14" width="72" height="72" rx="10" fill="#f3f5f2" stroke="#9aa59d" strokeWidth="3" strokeDasharray="6 5" />
        <text x="50" y="64" textAnchor="middle" fontSize="40" fontWeight="700" fill="#6b756e">?</text>
      </>
    )
  }

  if (glyph.kind === 'polygon') {
    const vertices: Point[] = Array.from({ length: glyph.sides }, (_, index) => {
      const angle = (-90 + (index * 360) / glyph.sides) * (Math.PI / 180)
      return [CENTER + 36 * Math.cos(angle), CENTER + 36 * Math.sin(angle)]
    })
    const [dotX, dotY] = vertices[glyph.dot]
    return (
      <>
        <polygon points={toAttribute(vertices)} fill="#fff" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx={dotX} cy={dotY} r="8" fill={INK} />
      </>
    )
  }

  const fills: Record<SpatialFill, string> = { white: '#fff', black: INK, striped: `url(#${patternId})` }
  const paint = { fill: fills[glyph.fill], stroke: INK, strokeWidth: 3.5, strokeLinejoin: 'round' as const }

  switch (glyph.kind) {
    case 'circle':
      return <circle cx="50" cy="50" r="34" {...paint} />
    case 'square':
      return <rect x="18" y="18" width="64" height="64" {...paint} />
    case 'diamond':
      return <polygon points="50,10 90,50 50,90 10,50" {...paint} />
    case 'triangle':
      return <polygon points="50,14 90,84 10,84" {...paint} />
    case 'arrow':
    case 'flag':
    case 'ell':
      return <polygon points={toAttribute(orient(orientedPoints[glyph.kind], glyph.rotation, glyph.mirror === true))} {...paint} />
  }
}

type SpatialVisualProps = {
  spec: SpatialVisualSpec
  compact?: boolean
}

export function SpatialVisual({ spec, compact = false }: SpatialVisualProps) {
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, '')

  return (
    <div
      className={`spatial-visual spatial-${spec.layout}${compact ? ' spatial-compact' : ''}${spec.cells.length === 1 ? ' spatial-single' : ''}`}
      style={spec.layout === 'sequence' ? { gridTemplateColumns: `repeat(${spec.cells.length}, minmax(0, 1fr))` } : undefined}
      aria-label={spec.label}
      role="img"
    >
      {spec.cells.map((glyph, index) => {
        const patternId = `${prefix}-hatch-${index}`
        const separator = spec.layout !== 'analogy' ? null : index % 2 === 0
          ? <span className="spatial-arrow" aria-hidden="true">→</span>
          : index === 1 ? <span className="spatial-divider" aria-hidden="true" /> : null
        return (
          <Fragment key={index}>
            <div className="spatial-cell">
              <svg viewBox={glyph.kind === 'net' ? '-4 -4 408 308' : '0 0 100 100'} aria-hidden="true">
                <defs>
                  <pattern id={patternId} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="9" height="9" fill="#fff" />
                    <line x1="0" y1="0" x2="0" y2="9" stroke={INK} strokeWidth="3.5" />
                  </pattern>
                </defs>
                <GlyphShape glyph={glyph} patternId={patternId} />
              </svg>
            </div>
            {separator}
          </Fragment>
        )
      })}
    </div>
  )
}
