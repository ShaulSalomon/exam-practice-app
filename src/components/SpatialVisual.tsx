import { Fragment, useId } from 'react'
import type { SpatialFill, SpatialGlyph, SpatialVisualSpec } from '../domain/types'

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

function GlyphShape({ glyph, patternId }: { glyph: SpatialGlyph; patternId: string }) {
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
              <svg viewBox="0 0 100 100" aria-hidden="true">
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
