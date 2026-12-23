import type {
  CubeSymbol,
  Fold,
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

export type Region = { top: number; bottom: number; left: number; right: number }

export const fullSheet: Region = { top: 0, bottom: 3, left: 0, right: 3 }

// The part of a folded 4x4 sheet that remains; the named side is where the folded half lands.
export function foldRegion(region: Region, fold: Fold): Region {
  const columns = (region.right - region.left + 1) / 2
  const rows = (region.bottom - region.top + 1) / 2

  if (fold === 'left') {
    return { ...region, right: region.right - columns }
  }
  if (fold === 'right') {
    return { ...region, left: region.left + columns }
  }
  if (fold === 'up') {
    return { ...region, bottom: region.bottom - rows }
  }
  return { ...region, top: region.top + rows }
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

const symbolNames: Record<CubeSymbol, string> = {
  dot: 'עיגול מלא',
  ring: 'עיגול ריק',
  block: 'ריבוע מלא',
  frame: 'ריבוע ריק',
  plus: 'פלוס',
  cross: 'איקס',
}
export const cubeSymbols = Object.keys(symbolNames) as CubeSymbol[]

// Lattice segments in a cell: 0-3 sides (top, right, bottom, left), 4 horizontal middle,
// 5 vertical middle, 6 and 7 diagonals. Dots 0-3 sit in the four quarters.
export const lineSegmentCount = 8
export const lineDotCount = 4
const segmentNames = ['קו עליון', 'קו ימני', 'קו תחתון', 'קו שמאלי', 'קו אמצע אופקי', 'קו אמצע אנכי', 'אלכסון יורד', 'אלכסון עולה']
const quarterNames = ['למעלה', 'מימין', 'משמאל', 'למטה']

const sorted = (values: number[]): string => [...values].sort((left, right) => left - right).join('.')

export function glyphKey(glyph: SpatialGlyph): string {
  switch (glyph.kind) {
    case 'polygon':
      return `polygon:${glyph.sides}:${glyph.dot}`
    case 'missing':
      return 'missing'
    case 'lines':
      return `lines:${sorted(glyph.segments)}:${sorted(glyph.dots)}`
    case 'paper':
      return `paper:${glyph.folds.join('.')}:${sorted(glyph.holes)}`
    case 'net':
      return `net:${glyph.faces.map((face) => `${face.row}${face.column}${face.symbol}`).join('.')}`
    case 'cube':
      return `cube:${glyph.top}:${glyph.front}:${glyph.right}`
    case 'symbol':
      return `symbol:${glyph.symbol}`
  }
  if (isOriented(glyph)) {
    const orientation = orientationOf(glyph)
    return `${glyph.kind}:${glyph.fill}:${orientation.turns}:${orientation.mirror ? 1 : 0}`
  }
  return `${glyph.kind}:${glyph.fill}`
}

export function describeGlyph(glyph: SpatialGlyph): string {
  switch (glyph.kind) {
    case 'polygon':
      return `נקודה בקודקוד ${glyph.dot + 1}`
    case 'missing':
      return 'חסר'
    case 'lines': {
      const parts = [...glyph.segments.map((segment) => segmentNames[segment]), ...glyph.dots.map((item) => `נקודה ${quarterNames[item]}`)]
      return `ציור: ${parts.join(', ')}`
    }
    case 'paper':
      return glyph.folds.length === 0
        ? `דף פתוח, חורים: ${glyph.holes.map((hole) => `שורה ${Math.floor(hole / 4) + 1} עמודה ${(hole % 4) + 1}`).join(', ')}`
        : 'דף מקופל'
    case 'net':
      return 'פריסת קובייה'
    case 'cube':
      return `קובייה: למעלה ${symbolNames[glyph.top]}, משמאל ${symbolNames[glyph.front]}, מימין ${symbolNames[glyph.right]}`
    case 'symbol':
      return symbolNames[glyph.symbol]
  }
  const base = `${kindNames[glyph.kind]} ${fillName(glyph.fill, glyph.kind)}`
  if (isOriented(glyph)) {
    const orientation = orientationOf(glyph)
    return `${base}, ${orientation.mirror ? 'משוקף, ' : ''}מסובב ${orientation.turns * 90} מעלות עם כיוון השעון`
  }
  return base
}
