import {
  composeOrientation,
  glyphKey,
  isOriented,
  isPlain,
  mod,
  normalizeOrientation,
  orientationOf,
  orientedKinds,
  rotations,
  sameOrientation,
  withOrientation,
} from './spatialGlyphs'
import type { Orientation, OrientedGlyph, PlainGlyph } from './spatialGlyphs'
import type { Question, SpatialFill, SpatialGlyph, SpatialOrientedKind, SpatialPlainKind } from './types'

// The solver is intentionally independent from the generator: it only sees the
// rendered glyphs (plus the stated task) and must reach the same single answer by itself.

const fillOrder: SpatialFill[] = ['white', 'striped', 'black']

type Solution = { glyph: SpatialGlyph } | { error: string }

// Every simple rule that explains the visible values must predict the same next value.
export function predictCyclic(values: number[], modulus: number): number[] {
  const count = values.length
  const predictions = new Set<number>()

  for (let first = 0; first < modulus; first += 1) {
    for (let delta = 0; delta < modulus; delta += 1) {
      const fits = values.slice(1).every((value, index) =>
        mod(value - values[index], modulus) === mod(first + index * delta, modulus))
      if (fits) {
        predictions.add(mod(values[count - 1] + first + (count - 1) * delta, modulus))
      }
    }
  }

  for (let period = 2; period <= 4 && period < count; period += 1) {
    if (values.every((value, index) => index < period || value === values[index - period])) {
      predictions.add(values[count - period])
    }
  }

  return [...predictions]
}

function uniquePrediction(values: number[], modulus: number, what: string): number | string {
  const predictions = predictCyclic(values, modulus)
  if (predictions.length === 0) {
    return `אין חוק פשוט שמסביר את ${what}`
  }
  if (predictions.length > 1) {
    return `${what}: יש יותר מחוק אחד שמתאים לנתונים`
  }
  return predictions[0]
}

function matrixPredictions(values: (string | null)[]): string[] {
  const at = (row: number, column: number) => values[row * 3 + column]
  const known = values.filter((value): value is string => value !== null)
  const predictions = new Set<string>()
  const others = (row: number, column: number) => !(row === 2 && column === 2)

  if (known.every((value) => value === known[0])) {
    predictions.add(known[0])
  }

  const columnsConstant = [0, 1, 2].every((column) =>
    [0, 1, 2].every((row) => !others(row, column) || at(row, column) === at(0, column)))
  if (columnsConstant) {
    predictions.add(at(0, 2) as string)
  }

  const rowsConstant = [0, 1, 2].every((row) =>
    [0, 1, 2].every((column) => !others(row, column) || at(row, column) === at(row, 0)))
  if (rowsConstant) {
    predictions.add(at(2, 0) as string)
  }

  const universe = new Set([0, 1, 2].map((column) => at(0, column) as string))
  if (universe.size === 3) {
    const lines = [
      ...[0, 1, 2].map((row) => [0, 1, 2].map((column) => at(row, column))),
      ...[0, 1, 2].map((column) => [0, 1, 2].map((row) => at(row, column))),
    ]
    const leftovers: string[] = []
    let consistent = true
    for (const line of lines) {
      const present = line.filter((value): value is string => value !== null)
      if (new Set(present).size !== present.length || present.some((value) => !universe.has(value))) {
        consistent = false
        break
      }
      if (present.length === 2) {
        leftovers.push([...universe].find((value) => !present.includes(value)) as string)
      }
    }
    if (consistent && leftovers.length === 2 && leftovers[0] === leftovers[1]) {
      predictions.add(leftovers[0])
    }
  }

  return [...predictions]
}

function solveMatrix(cells: SpatialGlyph[]): Solution {
  const known = cells.slice(0, 8)
  const plain = known.every(isPlain)
  const oriented = known.every(isOriented)
  if (!plain && !oriented) {
    return { error: 'תאי המטריצה אינם מאותה משפחה' }
  }
  if (oriented && known.some((cell) => (cell as OrientedGlyph).mirror)) {
    return { error: 'שיקוף אינו נתמך במטריצה' }
  }

  const simple = known as (PlainGlyph | OrientedGlyph)[]
  const single = (predictions: string[]) => (predictions.length === 1 ? predictions[0] : null)
  const kind = single(matrixPredictions([...simple.map((cell) => cell.kind), null]))
  const fill = single(matrixPredictions([...simple.map((cell) => cell.fill), null]))
  if (!kind || !fill) {
    return { error: 'אין חוק יחיד שמסביר את הצורה או את המילוי במטריצה' }
  }

  if (plain) {
    return { glyph: { kind: kind as SpatialPlainKind, fill: fill as SpatialFill } }
  }

  const rotation = single(matrixPredictions([...(simple as OrientedGlyph[]).map((cell) => String(cell.rotation)), null]))
  if (rotation === null) {
    return { error: 'אין חוק יחיד שמסביר את הכיוון במטריצה' }
  }
  return {
    glyph: {
      kind: kind as SpatialOrientedKind,
      fill: fill as SpatialFill,
      rotation: Number(rotation) as OrientedGlyph['rotation'],
    },
  }
}

function solveSequence(visible: SpatialGlyph[]): Solution {
  const first = visible[0]

  if (first.kind === 'polygon') {
    const polygons = visible.filter((cell) => cell.kind === 'polygon' && cell.sides === first.sides)
    if (polygons.length !== visible.length) {
      return { error: 'הצורות בסדרה אינן אותו מצולע' }
    }
    const next = uniquePrediction(polygons.map((cell) => (cell as typeof first).dot), first.sides, 'מיקום הנקודה')
    return typeof next === 'string' ? { error: next } : { glyph: { kind: 'polygon', sides: first.sides, dot: next } }
  }

  if (visible.every(isOriented)) {
    const turning = visible as OrientedGlyph[]
    if (turning.some((cell) => cell.mirror)) {
      return { error: 'שיקוף אינו נתמך בסדרה' }
    }
    const kind = uniquePrediction(turning.map((cell) => orientedKinds.indexOf(cell.kind)), 3, 'סוג הצורה')
    const rotation = uniquePrediction(turning.map((cell) => rotations.indexOf(cell.rotation)), 4, 'הסיבוב')
    const fill = uniquePrediction(turning.map((cell) => fillOrder.indexOf(cell.fill)), 3, 'המילוי')
    for (const part of [kind, rotation, fill]) {
      if (typeof part === 'string') {
        return { error: part }
      }
    }
    return {
      glyph: {
        kind: orientedKinds[kind as number],
        fill: fillOrder[fill as number],
        rotation: rotations[rotation as number],
      },
    }
  }

  return { error: 'סוג סדרה לא מוכר' }
}

const simpleOrientationChanges: Orientation[] = [
  { turns: 1, mirror: false },
  { turns: 2, mirror: false },
  { turns: 3, mirror: false },
  { turns: 0, mirror: true },
  { turns: 2, mirror: true },
]

// A changed kind or fill is "set" to the new value, so the third shape must start from the first one's value.
// Orientation changes are relative: the same turn or flip is applied to the third shape.
function solveAnalogy(first: SpatialGlyph, second: SpatialGlyph, third: SpatialGlyph): Solution {
  const allPlain = isPlain(first) && isPlain(second) && isPlain(third)
  const allOriented = isOriented(first) && isOriented(second) && isOriented(third)
  if (!allPlain && !allOriented) {
    return { error: 'שלוש הצורות באנלוגיה אינן מאותה משפחה' }
  }

  const a = first as PlainGlyph | OrientedGlyph
  const b = second as PlainGlyph | OrientedGlyph
  const c = third as PlainGlyph | OrientedGlyph
  const kindChanges = a.kind !== b.kind
  const fillChanges = a.fill !== b.fill
  if ((kindChanges && c.kind !== a.kind) || (fillChanges && c.fill !== a.fill)) {
    return { error: 'הצורה השלישית חייבת להתחיל מאותו סוג/מילוי כמו הראשונה כשהם משתנים' }
  }

  const kind = kindChanges ? b.kind : c.kind
  const fill = fillChanges ? b.fill : c.fill
  if (!allOriented) {
    return { glyph: { kind: kind as SpatialPlainKind, fill } }
  }

  const orientedA = a as OrientedGlyph
  const orientedB = b as OrientedGlyph
  const orientedC = c as OrientedGlyph
  const resultKind = kind as SpatialOrientedKind
  const startA = orientationOf(orientedA)
  const startB = orientationOf(orientedB)
  const startC = orientationOf(orientedC)

  let resultOrientation = startC
  if (!sameOrientation(startA, startB)) {
    if ((orientedA.kind === 'arrow') !== (orientedB.kind === 'arrow')) {
      return { error: 'שינוי סוג מחץ לצורה אחרת יחד עם שינוי כיוון הוא עמום' }
    }
    const valid = simpleOrientationChanges.filter((change) => sameOrientation(composeOrientation(change, startA), startB))
    if (valid.length === 0) {
      return { error: 'הכיוון בין הצורה הראשונה לשנייה אינו סיבוב או שיקוף פשוט' }
    }
    if (valid.some((change) => change.mirror) && orientedC.kind === 'arrow' && resultKind !== 'arrow') {
      return { error: 'שיקוף של חץ שהופך לצורה אחרת הוא עמום' }
    }
    const results = valid.map((change) => normalizeOrientation(resultKind, composeOrientation(change, startC)))
    if (results.some((result) => !sameOrientation(result, results[0]))) {
      return { error: 'סיבוב ושיקוף פשוטים נותנים תוצאות שונות' }
    }
    resultOrientation = results[0]
  }

  return { glyph: withOrientation({ kind: resultKind, fill, rotation: 0 }, resultOrientation) }
}

function outlierIndex(values: string[]): number | null {
  for (let index = 0; index < values.length; index += 1) {
    const rest = values.filter((_, other) => other !== index)
    if (rest.every((value) => value === rest[0]) && values[index] !== rest[0]) {
      return index
    }
  }
  return null
}

function verifyOdd(question: Question, glyphs: SpatialGlyph[]): string[] {
  if (glyphs.length !== 5) {
    return ['שאלת הצורה השונה חייבת לכלול חמש צורות']
  }
  const plain = glyphs.every(isPlain)
  const oriented = glyphs.every(isOriented)
  if (!plain && !oriented) {
    return ['הצורות אינן מאותה משפחה']
  }
  if (oriented && glyphs.some((glyph) => (glyph as OrientedGlyph).mirror)) {
    return ['שיקוף אינו נתמך בשאלת הצורה השונה']
  }

  const simple = glyphs as (PlainGlyph | OrientedGlyph)[]
  const readers: ((glyph: PlainGlyph | OrientedGlyph) => string)[] = [(glyph) => glyph.kind, (glyph) => glyph.fill]
  if (oriented) {
    readers.push((glyph) => String((glyph as OrientedGlyph).rotation))
  }

  const outliers = new Set(readers.flatMap((read) => {
    const index = outlierIndex(simple.map(read))
    return index === null ? [] : [index]
  }))
  if (outliers.size !== 1) {
    return [`מספר הצורות החריגות הוא ${outliers.size} במקום 1`]
  }
  return [...outliers][0] === question.correctIndex ? [] : ['התשובה המסומנת שונה מהצורה החריגה']
}

function verifyTransform(question: Question, task: 'rotated' | 'mirrored', optionGlyphs: SpatialGlyph[]): string[] {
  const reference = question.visual?.cells[0]
  if (question.visual?.cells.length !== 1 || !reference || !isOriented(reference) || reference.kind === 'arrow' || reference.mirror) {
    return ['הצורה המקורית חייבת להיות צורה א־סימטרית אחת ללא שיקוף']
  }
  if (!optionGlyphs.every(isOriented)) {
    return ['כל התשובות חייבות להיות צורות מסתובבות']
  }

  const matches = (optionGlyphs as OrientedGlyph[]).flatMap((option, index) => {
    const sameLook = option.kind === reference.kind && option.fill === reference.fill
    const mirrored = orientationOf(option).mirror
    return sameLook && (task === 'rotated' ? !mirrored : mirrored) ? [index] : []
  })
  if (matches.length !== 1) {
    return [`מספר התשובות הנכונות לפי הפותר הוא ${matches.length}`]
  }
  return matches[0] === question.correctIndex ? [] : ['התשובה המסומנת שונה מהתשובה שהפותר מצא']
}

export function verifySpatialQuestion(question: Question): string[] {
  const problems: string[] = []
  const { visual, optionVisuals } = question

  if (!optionVisuals) {
    return ['חסרות תשובות חזותיות']
  }
  if (optionVisuals.length < 5 || optionVisuals.length !== question.options.length) {
    problems.push('מספר התשובות החזותיות לא תקין')
  }
  if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex >= optionVisuals.length) {
    return [...problems, 'אינדקס התשובה הנכונה מחוץ לטווח']
  }
  if (!question.explanation.trim()) {
    problems.push('חסר הסבר')
  }

  const optionGlyphs = optionVisuals.map((option) => option.cells[0])
  if (optionVisuals.some((option) => option.cells.length !== 1) || optionGlyphs.some((glyph) => glyph.kind === 'missing')) {
    return [...problems, 'כל תשובה חייבת להיות תא אחד שאינו חסר']
  }

  const task = question.spatialTask
  if (task === 'odd') {
    return [...problems, ...verifyOdd(question, optionGlyphs)]
  }

  const optionKeys = optionGlyphs.map(glyphKey)
  if (new Set(optionKeys).size !== optionKeys.length) {
    problems.push('יש שתי תשובות זהות לעין')
  }
  if (!visual) {
    return [...problems, 'חסר חלק חזותי']
  }
  if (task === 'rotated' || task === 'mirrored') {
    return [...problems, ...verifyTransform(question, task, optionGlyphs)]
  }

  const lastCell = visual.cells[visual.cells.length - 1]
  const visible = visual.cells.slice(0, -1)
  if (lastCell?.kind !== 'missing' || visible.some((cell) => cell.kind === 'missing')) {
    return [...problems, 'התא החסר חייב להיות האחרון והיחיד']
  }

  let solution: Solution
  if (visual.layout === 'grid' && visual.cells.length === 9) {
    solution = solveMatrix(visual.cells)
  } else if (visual.layout === 'analogy' && visible.length === 3) {
    solution = solveAnalogy(visible[0], visible[1], visible[2])
  } else if (visual.layout === 'sequence') {
    solution = solveSequence(visible)
  } else {
    solution = { error: 'מבנה שאלה לא מוכר' }
  }
  if ('error' in solution) {
    return [...problems, solution.error]
  }

  const matches = optionKeys.flatMap((key, index) => (key === glyphKey(solution.glyph) ? [index] : []))
  if (matches.length !== 1) {
    problems.push(`מספר התשובות הנכונות לפי הפותר הוא ${matches.length}`)
  } else if (matches[0] !== question.correctIndex) {
    problems.push('התשובה המסומנת שונה מהתשובה שהפותר מצא')
  }

  return problems
}
