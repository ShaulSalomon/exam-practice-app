import type {
  SpatialFill,
  SpatialGlyph,
  SpatialOrientedKind,
  SpatialPlainKind,
  SpatialRotation,
} from './types'

export type PlainGlyph = Extract<SpatialGlyph, { kind: SpatialPlainKind }>
export type OrientedGlyph = Extract<SpatialGlyph, { rotation: SpatialRotation }>

export const plainKinds: SpatialPlainKind[] = ['circle', 'square', 'diamond', 'triangle']
export const orientedKinds: SpatialOrientedKind[] = ['arrow', 'flag', 'ell']
export const chiralKinds: SpatialOrientedKind[] = ['flag', 'ell']
export const fills: SpatialFill[] = ['white', 'black', 'striped']
export const rotations: SpatialRotation[] = [0, 90, 180, 270]

export const kindNames = {
  circle: 'עיגול',
  square: 'ריבוע',
  diamond: 'מעוין',
  triangle: 'משולש',
  arrow: 'חץ',
  flag: 'דגל',
  ell: 'צורת L',
} as const

const fillNames: Record<SpatialFill, string> = { white: 'לבן', black: 'שחור', striped: 'מפוספס' }
const fillNamesFeminine: Record<SpatialFill, string> = { white: 'לבנה', black: 'שחורה', striped: 'מפוספסת' }

export function fillName(fill: SpatialFill, kind?: SpatialPlainKind | SpatialOrientedKind): string {
  return kind === 'ell' ? fillNamesFeminine[fill] : fillNames[fill]
}

export function isOriented(glyph: SpatialGlyph): glyph is OrientedGlyph {
  return 'rotation' in glyph
}

export function isPlain(glyph: SpatialGlyph): glyph is PlainGlyph {
  return (plainKinds as string[]).includes(glyph.kind)
}

export function mod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus
}

// Orientation is a symmetry of the square: optional mirroring (left-right) followed by clockwise quarter turns.
export type Orientation = { turns: number; mirror: boolean }

export function isChiral(kind: SpatialOrientedKind): boolean {
  return kind !== 'arrow'
}

// The arrow is symmetric left-right, so mirroring it changes nothing.
export function normalizeOrientation(kind: SpatialOrientedKind, orientation: Orientation): Orientation {
  return { turns: mod(orientation.turns, 4), mirror: isChiral(kind) && orientation.mirror }
}

export function orientationOf(glyph: OrientedGlyph): Orientation {
  return normalizeOrientation(glyph.kind, { turns: glyph.rotation / 90, mirror: glyph.mirror === true })
}

// Applies `left` to the picture after `right` has already been applied.
export function composeOrientation(left: Orientation, right: Orientation): Orientation {
  return {
    turns: mod(left.turns + (left.mirror ? -right.turns : right.turns), 4),
    mirror: left.mirror !== right.mirror,
  }
}

export function sameOrientation(first: Orientation, second: Orientation): boolean {
  return mod(first.turns, 4) === mod(second.turns, 4) && first.mirror === second.mirror
}

export function withOrientation(glyph: OrientedGlyph, orientation: Orientation): OrientedGlyph {
  const normalized = normalizeOrientation(glyph.kind, orientation)
  const turned = { kind: glyph.kind, fill: glyph.fill, rotation: (normalized.turns * 90) as SpatialRotation }
  return normalized.mirror ? { ...turned, mirror: true } : turned
}

export function glyphKey(glyph: SpatialGlyph): string {
  if (glyph.kind === 'polygon') {
    return `polygon:${glyph.sides}:${glyph.dot}`
  }
  if (glyph.kind === 'missing') {
    return 'missing'
  }
  if (isOriented(glyph)) {
    const orientation = orientationOf(glyph)
    return `${glyph.kind}:${glyph.fill}:${orientation.turns}:${orientation.mirror ? 1 : 0}`
  }
  return `${glyph.kind}:${glyph.fill}`
}

export function describeGlyph(glyph: SpatialGlyph): string {
  if (glyph.kind === 'polygon') {
    return `נקודה בקודקוד ${glyph.dot + 1}`
  }
  if (glyph.kind === 'missing') {
    return 'חסר'
  }
  const base = `${kindNames[glyph.kind]} ${fillName(glyph.fill, glyph.kind)}`
  if (isOriented(glyph)) {
    const orientation = orientationOf(glyph)
    return `${base}, ${orientation.mirror ? 'משוקף, ' : ''}מסובב ${orientation.turns * 90} מעלות עם כיוון השעון`
  }
  return base
}
