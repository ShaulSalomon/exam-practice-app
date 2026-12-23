export type Category = 'verbal' | 'math' | 'spatial'

export type Difficulty = 1 | 2 | 3 | 4 | 5
export type DifficultyRange = { min: Difficulty; max: Difficulty }

export type Fold = 'left' | 'right' | 'up' | 'down'
export type CubeSymbol = 'dot' | 'ring' | 'block' | 'frame' | 'plus' | 'cross'
export type NetFace = { row: number; column: number; symbol: CubeSymbol }

export type SpatialFill = 'white' | 'black' | 'striped'
export type SpatialRotation = 0 | 90 | 180 | 270
export type SpatialPlainKind = 'circle' | 'square' | 'diamond' | 'triangle'
export type SpatialOrientedKind = 'arrow' | 'flag' | 'ell'

export type SpatialGlyph =
  | { kind: SpatialPlainKind; fill: SpatialFill }
  // Mirroring is applied first and the clockwise rotation after it.
  | { kind: SpatialOrientedKind; fill: SpatialFill; rotation: SpatialRotation; mirror?: boolean }
  | { kind: 'polygon'; sides: number; dot: number }
  | { kind: 'missing' }
  // Segment and dot indexes are listed in spatialGlyphs.
  | { kind: 'lines'; segments: number[]; dots: number[] }
  // A square sheet folded in the listed order; holes are cells of a 4x4 grid.
  | { kind: 'paper'; folds: Fold[]; holes: number[] }
  | { kind: 'net'; faces: NetFace[] }
  | { kind: 'cube'; top: CubeSymbol; front: CubeSymbol; right: CubeSymbol }
  | { kind: 'symbol'; symbol: CubeSymbol }

export type SpatialVisualSpec = {
  layout: 'sequence' | 'grid' | 'analogy' | 'net'
  cells: SpatialGlyph[]
  label: string
}

// Defines what a spatial question asks when the visuals alone do not say so.
export type SpatialTask = 'odd' | 'rotated' | 'mirrored' | 'unfold' | 'opposite' | 'corner'

export type Question = {
  id: string
  category: Category
  skill: string
  difficulty: Difficulty
  prompt: string
  visual?: SpatialVisualSpec
  options: string[]
  optionVisuals?: SpatialVisualSpec[]
  correctIndex: number
  explanation: string
  spatialTask?: SpatialTask
}

export type AttemptMode = 'practice' | 'exam'

export type Attempt = {
  id: string
  mode: AttemptMode
  category: Category | 'mixed'
  questionIds: string[]
  answers: Record<string, number>
  currentIndex: number
  startedAt: number
  durationSeconds: number | null
  completedAt: number | null
}

export type CompletedAttempt = Attempt & {
  completedAt: number
  correctCount: number
  totalCount: number
}
