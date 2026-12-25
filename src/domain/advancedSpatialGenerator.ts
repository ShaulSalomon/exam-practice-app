import { cubeSymbols, foldRegion, fullSheet, lineDotCount, lineSegmentCount, type Region } from './spatialGlyphs'
import { assemble, distractors, int, pick, shuffle, visual, type Builder, type Random, type Spec } from './spatialKit'
import type { CubeSymbol, Difficulty, Fold, NetFace, SpatialGlyph } from './types'

const range = (count: number): number[] => Array.from({ length: count }, (_, index) => index)

// ---- Line matrices: in every row the right cell combines the two others ----

type SetOperation = 'union' | 'common' | 'difference' | 'exclusive'

const operate: Record<SetOperation, (a: number[], b: number[]) => number[]> = {
  union: (a, b) => [...new Set([...a, ...b])],
  common: (a, b) => a.filter((item) => b.includes(item)),
  difference: (a, b) => a.filter((item) => !b.includes(item)),
  exclusive: (a, b) => [...a.filter((item) => !b.includes(item)), ...b.filter((item) => !a.includes(item))],
}

const operationText: Record<SetOperation, string> = {
  union: 'מצרפים את כל מה שמופיע בשתי הצורות',
  common: 'משאירים רק את מה שמופיע בשתי הצורות',
  difference: 'מוחקים מהצורה השמאלית את מה שמופיע גם באמצעית',
  exclusive: 'משאירים את מה שמופיע בדיוק באחת משתי הצורות, ומוחקים את המשותף',
}

type Cell = { segments: number[]; dots: number[] }

const toggle = (values: number[], item: number): number[] =>
  values.includes(item) ? values.filter((value) => value !== item) : [...values, item]

const linesGlyph = ({ segments, dots }: Cell): SpatialGlyph => ({
  kind: 'lines',
  segments: [...segments].sort((a, b) => a - b),
  dots: [...dots].sort((a, b) => a - b),
})

function buildLines(operations: SetOperation[], withDots: boolean, difficulty: Difficulty): Builder {
  return (random, id) => {
    const operation = pick(operations, random)
    const dotOperation = pick((['union', 'common', 'exclusive'] as const).filter((item) => item !== operation), random)
    const subset = (size: number, count: number) => shuffle(range(size), random).slice(0, count)
    const rows = range(3).map(() => {
      const left: Cell = { segments: subset(lineSegmentCount, 3 + int(random, 2)), dots: withDots ? subset(lineDotCount, 2) : [] }
      const middle: Cell = { segments: subset(lineSegmentCount, 2 + int(random, 2)), dots: withDots ? subset(lineDotCount, 2) : [] }
      const combine = (op: SetOperation): Cell => ({
        segments: operate[op](left.segments, middle.segments),
        dots: withDots ? operate[dotOperation](left.dots, middle.dots) : [],
      })
      return { left, middle, combine, right: combine(operation) }
    })
    const empty = ({ segments, dots }: Cell) => segments.length + dots.length === 0
    const grid = rows.flatMap((row) => [row.left, row.middle, row.right])
    const last = rows[2]
    const correct = linesGlyph(last.right)
    const otherRules = (Object.keys(operate) as SetOperation[]).map((op) => linesGlyph(last.combine(op)))
    const nearMisses = shuffle(range(lineSegmentCount), random)
      .map((segment) => linesGlyph({ segments: toggle(last.right.segments, segment), dots: last.right.dots }))
    const dotMisses = withDots
      ? shuffle(range(lineDotCount), random).slice(0, 2).map((dot) => linesGlyph({ segments: last.right.segments, dots: toggle(last.right.dots, dot) }))
      : []
    const candidates = [...otherRules, ...dotMisses, ...nearMisses]
      .filter((glyph) => glyph.kind !== 'lines' || glyph.segments.length + glyph.dots.length > 0)

    const question = assemble({
      id,
      skill: withDots ? 'מטריצת קווים ונקודות' : 'מטריצת חיבור וחיסור קווים',
      difficulty,
      prompt: difficulty <= 3
        ? 'בכל שורה, שני ציורים יוצרים את הימני.\nאיזה ציור חסר?'
        : 'בכל שורה הציור הימני נוצר משני הציורים האחרים לפי אותו חוק. איזה ציור חסר?',
      question: visual([...grid.slice(0, 8).map(linesGlyph), { kind: 'missing' }], 'grid'),
      correct,
      wrong: distractors(correct, candidates, 5),
      explanation: withDots
        ? `בקווים: ${operationText[operation]}. בנקודות, לפי חוק נפרד: ${operationText[dotOperation]}.`
        : `${operationText[operation]}.`,
    }, random)

    // A blank cell would look like a rendering error.
    return grid.some(empty) ? { ...question, correctIndex: -1 } : question
  }
}

// ---- Paper folding and punching on a 4x4 sheet ----

const regionCells = (region: Region): number[] =>
  range(16).filter((cell) => {
    const [row, column] = [Math.floor(cell / 4), cell % 4]
    return row >= region.top && row <= region.bottom && column >= region.left && column <= region.right
  })

// Mirrors the holes back across every fold, from the last fold to the first.
function unfold(folds: Fold[], holes: number[], skip = -1): number[] {
  const regions = folds.reduce<Region[]>((list, fold) => [...list, foldRegion(list[list.length - 1], fold)], [fullSheet])

  return folds.reduceRight((current, fold, index) => {
    if (index === skip) {
      return current
    }
    const before = regions[index]
    const mirrored = current.map((cell) => {
      const [row, column] = [Math.floor(cell / 4), cell % 4]
      return fold === 'left' || fold === 'right'
        ? row * 4 + (before.left + before.right - column)
        : (before.top + before.bottom - row) * 4 + column
    })
    return [...new Set([...current, ...mirrored])]
  }, holes)
}

const paper = (folds: Fold[], holes: number[]): SpatialGlyph => ({
  kind: 'paper',
  folds,
  holes: [...holes].sort((a, b) => a - b),
})

const foldNames: Record<Fold, string> = {
  left: 'החצי הימני מקופל שמאלה',
  right: 'החצי השמאלי מקופל ימינה',
  up: 'החצי התחתון מקופל למעלה',
  down: 'החצי העליון מקופל למטה',
}

function randomFolds(count: number, random: Random): Fold[] {
  const horizontal: Fold[] = ['left', 'right']
  const vertical: Fold[] = ['up', 'down']
  const axes = shuffle(count === 1
    ? [pick(['h', 'v'], random)]
    : count === 2 ? ['h', 'v'] : ['h', 'v', pick(['h', 'v'], random)], random)

  return axes.map((axis) => pick(axis === 'h' ? horizontal : vertical, random))
}

function buildFold(foldCount: 1 | 2 | 3, holeCount: number, difficulty: Difficulty): Builder {
  return (random, id) => {
    const folds = randomFolds(foldCount, random)
    const region = folds.reduce(foldRegion, fullSheet)
    const holes = shuffle(regionCells(region), random).slice(0, holeCount)
    const answer = unfold(folds, holes)
    const correct = paper([], answer)
    const skipped = range(folds.length).map((index) => paper([], unfold(folds, holes, index)))
    const shifted = answer.map((cell) => paper([], answer.map((other) => (other === cell ? (other + 1) % 16 : other))))
    const otherHoles = shuffle(regionCells(region), random).map((cell) => paper([], unfold(folds, [cell, ...holes.slice(1)])))
    const rowShift = paper([], answer.map((cell) => (cell + 4) % 16))
    const columnShift = paper([], answer.map((cell) => Math.floor(cell / 4) * 4 + ((cell + 1) % 4)))
    const candidates = shuffle([...skipped, ...otherHoles.slice(0, 2), rowShift, columnShift], random)

    const punched = holeCount === 1 ? 'חור' : `${holeCount} חורים`

    return assemble({
      id,
      skill: 'קיפול וניקוב נייר',
      difficulty,
      prompt: difficulty <= 3
        ? `מקפלים דף ועושים ${punched} (משמאל לימין).\nאיך ייראה הדף הפתוח?`
        : `מקפלים דף ריבועי ואז מנקבים בו ${punched} (משמאל לימין). איך ייראה הדף כשיפתחו אותו?`,
      question: visual([
        ...folds.map((_, index) => paper(folds.slice(0, index + 1), [])),
        paper(folds, holes),
      ], 'sequence'),
      task: 'unfold',
      correct,
      wrong: distractors(correct, [...candidates, ...shifted], 5),
      explanation: `סדר הקיפולים: ${folds.map((fold) => foldNames[fold]).join(', ואז ')}. פותחים מהקיפול האחרון לראשון, ובכל פתיחה כל חור מופיע גם בתמונת המראה שלו מעבר לקו הקיפול.`,
    }, random)
  }
}

// ---- Cube nets ----

// Nets with a belt of four faces in the middle row, one face above and one below.
function randomNet(random: Random): NetFace[] {
  const symbols = shuffle(cubeSymbols, random)
  const top = int(random, 4)
  const bottom = int(random, 4)
  const cells = [[0, top], [1, 0], [1, 1], [1, 2], [1, 3], [2, bottom]]

  return cells.map(([row, column], index) => ({ row, column, symbol: symbols[index] }))
}

type Vector = [x: number, y: number, z: number]

// Belt faces go left, front, right, back around the cube.
const beltNormals: Vector[] = [[-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]]

const faceNormals = (faces: NetFace[]): Array<{ symbol: CubeSymbol; normal: Vector }> =>
  faces.map((face) => ({
    symbol: face.symbol,
    normal: face.row === 1 ? beltNormals[face.column] : face.row === 0 ? [0, 1, 0] : [0, -1, 0],
  }))

const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

const triple = (a: Vector, b: Vector, c: Vector): number =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])

type CubeView = { kind: 'cube'; top: CubeSymbol; front: CubeSymbol; right: CubeSymbol }

function cubeViews(faces: NetFace[]) {
  const placed = faceNormals(faces)
  const views: Array<{ view: CubeView; possible: boolean; adjacent: boolean }> = []

  for (const top of placed) {
    for (const front of placed) {
      for (const right of placed) {
        if (new Set([top.symbol, front.symbol, right.symbol]).size !== 3) {
          continue
        }
        const adjacent = dot(top.normal, front.normal) === 0 && dot(top.normal, right.normal) === 0 && dot(front.normal, right.normal) === 0
        views.push({
          view: { kind: 'cube', top: top.symbol, front: front.symbol, right: right.symbol },
          adjacent,
          possible: adjacent && triple(top.normal, front.normal, right.normal) === 1,
        })
      }
    }
  }

  return views
}

const buildOpposite: Builder = (random, id) => {
  const faces = randomNet(random)
  const placed = faceNormals(faces)
  const target = pick(placed, random)
  const answer = placed.find((face) => dot(face.normal, target.normal) === -1) as (typeof placed)[number]

  return assemble({
    id,
    skill: 'פריסת קובייה: פאות נגדיות',
    difficulty: 3,
    prompt: 'מקפלים לקובייה.\nאיזה סמל יהיה מול הסמל שבצד?',
    question: visual([{ kind: 'net', faces }, { kind: 'symbol', symbol: target.symbol }], 'net'),
    task: 'opposite',
    correct: { kind: 'symbol', symbol: answer.symbol },
    wrong: cubeSymbols.filter((symbol) => symbol !== answer.symbol).map((symbol) => ({ kind: 'symbol', symbol })),
    explanation: 'בשורה של ארבע פאות, פאות שביניהן פאה אחת הן נגדיות. שתי הפאות שמעל השורה ומתחתיה נגדיות זו לזו.',
  }, random)
}

// With `mirrored`, every wrong cube shows three touching faces in the wrong order.
function buildCorner(mirrored: boolean): Builder {
  return (random, id) => {
    const faces = randomNet(random)
    const views = shuffle(cubeViews(faces), random)
    const correct = views.find((item) => item.possible)!.view
    const impossible = views.filter((item) => !item.possible)
    const wrong = mirrored
      ? impossible.filter((item) => item.adjacent)
      : [...impossible.filter((item) => !item.adjacent).slice(0, 4), ...impossible.filter((item) => item.adjacent).slice(0, 1)]

    return assemble({
      id,
      skill: 'פריסת קובייה: בחירת הקובייה',
      difficulty: mirrored ? 5 : 4,
      prompt: 'איזו מהקוביות אפשר להרכיב מהפריסה?',
      question: visual([{ kind: 'net', faces }], 'net'),
      task: 'corner',
      correct,
      wrong: distractors(correct, wrong.map((item) => item.view), 5),
      explanation: 'קודם פוסלים קוביות שמראות זו לצד זו שתי פאות נגדיות. אחר כך בודקים שסדר שלוש הפאות סביב הפינה זהה לזה שמתקבל בקיפול, ולא תמונת מראה שלו.',
    }, random)
  }
}

export const advancedSpatialSpecs: Spec[] = [
  { family: 'lines', difficulty: 3, count: 8, build: buildLines(['union'], false, 3) },
  { family: 'lines', difficulty: 4, count: 8, build: buildLines(['difference', 'exclusive'], false, 4) },
  { family: 'lines', difficulty: 5, count: 10, build: buildLines(['exclusive', 'difference', 'union'], true, 5) },
  { family: 'fold', difficulty: 3, count: 8, build: buildFold(1, 2, 3) },
  { family: 'fold', difficulty: 4, count: 10, build: buildFold(2, 1, 4) },
  { family: 'fold', difficulty: 5, count: 10, build: buildFold(2, 2, 5) },
  { family: 'net', difficulty: 3, count: 8, build: buildOpposite },
  { family: 'corner', difficulty: 4, count: 10, build: buildCorner(false) },
  { family: 'corner', difficulty: 5, count: 10, build: buildCorner(true) },
]
