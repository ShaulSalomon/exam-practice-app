import {
  chiralKinds,
  composeOrientation,
  describeGlyph,
  fillName,
  fills,
  glyphKey,
  isOriented,
  kindNames,
  mod,
  orientationOf,
  orientedKinds,
  plainKinds,
  rotations,
  withOrientation,
} from './spatialGlyphs'
import type { Orientation, OrientedGlyph, PlainGlyph } from './spatialGlyphs'
import { verifySpatialQuestion } from './spatialSolver'
import type { Difficulty, Question, SpatialFill, SpatialGlyph, SpatialTask, SpatialVisualSpec } from './types'

type Random = () => number
type Level = 1 | 2 | 3
type Builder = (random: Random, id: string, index: number) => Question

function seededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }
  return result
}

function int(random: Random, limit: number): number {
  return Math.floor(random() * limit)
}

function pick<T>(items: readonly T[], random: Random): T {
  return items[int(random, items.length)]
}

function visual(cells: SpatialGlyph[], layout: SpatialVisualSpec['layout']): SpatialVisualSpec {
  return { layout, cells, label: cells.map(describeGlyph).join(', ') }
}

function turned(kind: OrientedGlyph['kind'], fill: SpatialFill, orientation: Orientation): OrientedGlyph {
  return withOrientation({ kind, fill, rotation: 0 }, orientation)
}

type Parts = {
  id: string
  skill: string
  difficulty: Difficulty
  prompt: string
  question?: SpatialVisualSpec
  task?: SpatialTask
  correct: SpatialGlyph
  wrong: SpatialGlyph[]
  explanation: string
}

function assemble(parts: Parts, random: Random): Question {
  const choices = shuffle([parts.correct, ...parts.wrong], random)
  return {
    id: parts.id,
    category: 'spatial',
    skill: parts.skill,
    difficulty: parts.difficulty,
    prompt: parts.prompt,
    ...(parts.question ? { visual: parts.question } : {}),
    options: choices.map(describeGlyph),
    optionVisuals: choices.map((choice) => visual([choice], 'sequence')),
    correctIndex: choices.findIndex((choice) => glyphKey(choice) === glyphKey(parts.correct)),
    explanation: parts.explanation,
    ...(parts.task ? { spatialTask: parts.task } : {}),
  }
}

// All glyphs that differ from `correct` in exactly one attribute.
function singleVariants(correct: OrientedGlyph): OrientedGlyph[] {
  return [
    ...orientedKinds.filter((kind) => kind !== correct.kind).map((kind) => ({ ...correct, kind })),
    ...fills.filter((fill) => fill !== correct.fill).map((fill) => ({ ...correct, fill })),
    ...rotations.filter((rotation) => rotation !== correct.rotation).map((rotation) => ({ ...correct, rotation })),
  ]
}

const levelNames: Record<Level, string> = { 1: 'תכונה אחת', 2: 'שתי תכונות', 3: 'שלוש תכונות' }

function turnPhrase(quarterTurns: number): string {
  return ['', 'מסתובבת רבע סיבוב (90 מעלות) עם כיוון השעון', 'מסתובבת חצי סיבוב (180 מעלות)', 'מסתובבת רבע סיבוב (90 מעלות) נגד כיוון השעון'][quarterTurns]
}

// Orthogonal 3x3 Latin squares: every row and column holds each shape once and each fill once.
function buildMatrix(level: Level): Builder {
  return (random, id) => {
    const oriented = level === 3
    const kinds = shuffle(oriented ? orientedKinds : plainKinds, random).slice(0, 3)
    const fillCycle = shuffle(fills, random)
    const constantFill = pick(fills, random)
    const turnsByLine = shuffle(rotations, random).slice(0, 3)
    const mirror = random() < 0.5
    const transpose = random() < 0.5
    const byColumn = random() < 0.5
    const grid: SpatialGlyph[] = []

    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        let r = row
        let c = mirror ? 2 - column : column
        if (transpose) {
          ;[r, c] = [c, r]
        }
        const kind = kinds[mod(c - r, 3)]
        const fill = level === 1 ? constantFill : fillCycle[(c + r) % 3]
        grid.push(oriented
          ? { kind: kind as OrientedGlyph['kind'], fill, rotation: turnsByLine[byColumn ? column : row] }
          : { kind: kind as PlainGlyph['kind'], fill })
      }
    }

    const correct = grid[8]
    let wrong: SpatialGlyph[]
    if (isOriented(correct)) {
      wrong = singleVariants(correct)
    } else {
      const everyCombination = plainKinds.flatMap((kind) => fills.map((fill): SpatialGlyph => ({ kind, fill })))
      wrong = shuffle(everyCombination.filter((glyph) => glyphKey(glyph) !== glyphKey(correct)), random).slice(0, 7)
    }

    const kindName = kindNames[correct.kind as keyof typeof kindNames]
    const rules = [`בכל שורה ובכל עמודה כל צורה מופיעה פעם אחת בדיוק. בשורה השלישית (וגם בעמודה השלישית) עדיין לא הופיעה הצורה "${kindName}".`]
    if (level === 1) {
      rules.push(`המילוי זהה בכל הלוח: ${fillName((correct as PlainGlyph).fill)}.`)
    } else {
      rules.push(`גם כל סוג מילוי מופיע פעם אחת בכל שורה ועמודה, ובשורה השלישית עדיין לא הופיע המילוי "${fillName((correct as PlainGlyph).fill)}".`)
    }
    if (isOriented(correct)) {
      rules.push(`הכיוון קבוע בכל ${byColumn ? 'עמודה' : 'שורה'}, ובשורה/עמודה האחרונה הוא ${correct.rotation} מעלות עם כיוון השעון.`)
    }

    return assemble({
      id,
      skill: `מטריצה: ${levelNames[level]}`,
      difficulty: level,
      prompt: 'בחרו את הצורה המשלימה את המטריצה במקום סימן השאלה.',
      question: visual([...grid.slice(0, 8), { kind: 'missing' }], 'grid'),
      correct,
      wrong,
      explanation: rules.join(' '),
    }, random)
  }
}

function vertexCount(count: number): string {
  return count === 1 ? 'קודקוד אחד' : `${count} קודקודים`
}

function buildMovingDot(growing: boolean): Builder {
  return (random, id) => {
    const firstStep = growing ? pick([1, 2], random) : 0
    const sides = growing ? pick(firstStep === 1 ? [6, 7, 8] : [7, 8], random) : pick([5, 6, 7, 8], random)
    const constantStep = 1 + int(random, sides - 1)
    const steps = Array.from({ length: 5 }, (_, index) => (growing ? firstStep + index : constantStep))
    const dots = [int(random, sides)]
    for (const step of steps) {
      dots.push(mod(dots[dots.length - 1] + step, sides))
    }

    const polygon = (dot: number): SpatialGlyph => ({ kind: 'polygon', sides, dot })
    const correct = polygon(dots[5])
    const wrong = Array.from({ length: sides }, (_, dot) => polygon(dot)).filter((glyph) => glyphKey(glyph) !== glyphKey(correct))

    let rule: string
    if (growing) {
      rule = `בצעד הראשון הנקודה זזה ${vertexCount(firstStep)} עם כיוון השעון, ובכל צעד אחריו היא זזה קודקוד אחד יותר מאשר בצעד הקודם. בצעד האחרון היא זזה ${vertexCount(firstStep + 4)}.`
    } else if (constantStep * 2 > sides) {
      rule = `בכל צעד הנקודה זזה ${vertexCount(sides - constantStep)} נגד כיוון השעון.`
    } else {
      rule = `בכל צעד הנקודה זזה ${vertexCount(constantStep)} עם כיוון השעון.`
    }

    return assemble({
      id,
      skill: growing ? 'סדרה: נקודה נעה בצעדים גדלים' : 'סדרה: נקודה נעה על צורה',
      difficulty: growing ? 2 : 1,
      prompt: 'הנקודה השחורה נעה על קודקודי הצורה לפי חוק קבוע. באיזה קודקוד תהיה הנקודה בצורה הבאה?',
      question: visual([...dots.slice(0, 5).map(polygon), { kind: 'missing' }], 'sequence'),
      correct,
      wrong,
      explanation: `${rule} ממשיכים את התנועה מהמיקום האחרון, והנקודה מגיעה למקום המסומן בתשובה הנכונה.`,
    }, random)
  }
}

// Level = how many attributes (turn, fill, shape) change from step to step.
function buildSequence(level: Level): Builder {
  return (random, id) => {
    const startTurns = int(random, 4)
    const turnStep = pick([1, 2, 3], random)
    const constantKind = pick(orientedKinds, random)
    const constantFill = pick(fills, random)
    const fillCycle = shuffle(fills, random)
    const kindCycle = shuffle(orientedKinds, random)
    const fillAlternates = random() < 0.5
    const kindAlternates = random() < 0.5

    const glyphAt = (index: number): OrientedGlyph => ({
      kind: level < 3 ? constantKind : kindAlternates ? kindCycle[index % 2] : kindCycle[index % 3],
      fill: level < 2 ? constantFill : fillAlternates ? fillCycle[index % 2] : fillCycle[index % 3],
      rotation: rotations[mod(startTurns + index * turnStep, 4)],
    })

    const sentences = [`בכל צעד הצורה ${turnPhrase(turnStep)}.`]
    if (level >= 2) {
      sentences.push(fillAlternates
        ? `המילוי מתחלף בין ${fillName(fillCycle[0])} לבין ${fillName(fillCycle[1])}.`
        : `המילוי חוזר בסדר קבוע של שלושה: ${fillCycle.map((fill) => fillName(fill)).join(', ')}.`)
    }
    if (level === 3) {
      sentences.push(kindAlternates
        ? `סוג הצורה מתחלף בין ${kindNames[kindCycle[0]]} לבין ${kindNames[kindCycle[1]]}.`
        : `סוג הצורה חוזר בסדר קבוע של שלושה: ${kindCycle.map((kind) => kindNames[kind]).join(', ')}.`)
    }

    return assemble({
      id,
      skill: `סדרה: ${levelNames[level]}`,
      difficulty: level,
      prompt: level === 1
        ? 'הצורה בסדרה משתנה לפי חוק קבוע. בחרו את הצורה שממשיכה את הסדרה.'
        : 'כל תכונה של הצורה בסדרה משתנה לפי חוק קבוע משלה. בחרו את הצורה שממשיכה את הסדרה.',
      question: visual([...Array.from({ length: 5 }, (_, index) => glyphAt(index)), { kind: 'missing' }], 'sequence'),
      correct: glyphAt(5),
      wrong: singleVariants(glyphAt(5)),
      explanation: `${sentences.join(' ')} ממשיכים את כל החוקים יחד לצעד הבא.`,
    }, random)
  }
}

type OddAttribute = 'kind' | 'fill' | 'rotation'
const oddAttributeText: Record<OddAttribute, string> = {
  kind: 'אותו סוג צורה',
  fill: 'אותו מילוי',
  rotation: 'אותו כיוון',
}

function hasOutlierPattern(values: readonly unknown[]): boolean {
  return values.some((value) => values.filter((other) => other === value).length === values.length - 1)
}

// Level = how many attributes vary between the five shapes; only one of them is the shared rule.
function buildOdd(level: Level): Builder {
  return (random, id) => {
    const oriented = level === 3
    const inPlay: OddAttribute[] = (['kind', 'fill', 'rotation'] as const).slice(0, level)
    const rule = pick(inPlay, random)
    const oddIndex = int(random, 5)
    const domains: Record<OddAttribute, readonly (string | number)[]> = {
      kind: oriented ? orientedKinds : plainKinds,
      fill: fills,
      rotation: rotations,
    }

    const columns = {} as Record<OddAttribute, (string | number)[]>
    for (const attribute of ['kind', 'fill', 'rotation'] as const) {
      const domain = domains[attribute]
      if (!inPlay.includes(attribute)) {
        columns[attribute] = Array(5).fill(pick(domain, random))
      } else if (attribute === rule) {
        const shared = pick(domain, random)
        const different = pick(domain.filter((value) => value !== shared), random)
        columns[attribute] = Array.from({ length: 5 }, (_, index) => (index === oddIndex ? different : shared))
      } else {
        let values: (string | number)[]
        do {
          values = Array.from({ length: 5 }, () => pick(domain, random))
        } while (new Set(values).size < 2 || hasOutlierPattern(values))
        columns[attribute] = values
      }
    }

    const glyphs = Array.from({ length: 5 }, (_, index): SpatialGlyph => (oriented
      ? { kind: columns.kind[index] as OrientedGlyph['kind'], fill: columns.fill[index] as SpatialFill, rotation: columns.rotation[index] as OrientedGlyph['rotation'] }
      : { kind: columns.kind[index] as PlainGlyph['kind'], fill: columns.fill[index] as SpatialFill }))

    return assemble({
      id,
      skill: `צורה שונה: ${levelNames[level]}`,
      difficulty: level,
      prompt: 'ארבע מהצורות חולקות תכונה משותפת (סוג הצורה, המילוי או הכיוון), וצורה אחת שונה מהן באותה תכונה. איזו צורה שונה?',
      task: 'odd',
      correct: glyphs[oddIndex],
      wrong: glyphs.filter((_, index) => index !== oddIndex),
      explanation: `ארבע מהצורות חולקות ${oddAttributeText[rule]}, והצורה האחת שנבחרה שונה מהן בכך. שאר התכונות משתנות בין הצורות ואינן הכלל.`,
    }, random)
  }
}

// Level = how many attributes the options differ in: orientation class, fill and shape.
function buildTransform(level: Level): Builder {
  return (random, id, index) => {
    const task: 'rotated' | 'mirrored' = index % 2 === 0 ? 'rotated' : 'mirrored'
    const mirroredAnswer = task === 'mirrored'
    const kind = pick(chiralKinds, random)
    const otherKind = chiralKinds.find((candidate) => candidate !== kind) as OrientedGlyph['kind']
    const fill = pick(fills, random)
    const turns = int(random, 4)
    const reference = turned(kind, fill, { turns, mirror: false })
    const make = (glyphKind: OrientedGlyph['kind'], glyphFill: SpatialFill, glyphTurns: number, mirror: boolean) =>
      turned(glyphKind, glyphFill, { turns: glyphTurns, mirror })
    const allTurns = [0, 1, 2, 3]

    const correctTurns = pick(mirroredAnswer ? allTurns : allTurns.filter((value) => value !== turns), random)
    const correct = make(kind, fill, correctTurns, mirroredAnswer)
    const otherFills = fills.filter((value) => value !== fill)
    const wrongOrientation = allTurns.map((value) => make(kind, fill, value, !mirroredAnswer))
    const wrongFill = otherFills.flatMap((value) => allTurns.map((quarter) => make(kind, value, quarter, mirroredAnswer)))
    const wrongKind = allTurns.map((quarter) => make(otherKind, fill, quarter, mirroredAnswer))
    const take = <T,>(pool: T[], count: number) => shuffle(pool, random).slice(0, count)
    const wrong = level === 1
      ? take(wrongOrientation, 4)
      : level === 2
        ? [...take(wrongOrientation, 3), ...take(wrongFill, 4)]
        : [...take(wrongOrientation, 2), ...take(wrongFill, 2), ...take(wrongKind, 3)]

    const checks = ['בודקים אם צד הצורה נשמר.']
    if (level >= 2) {
      checks.push('בודקים גם שהמילוי זהה.')
    }
    if (level === 3) {
      checks.push('ובודקים שסוג הצורה זהה.')
    }

    return assemble({
      id,
      skill: `סיבוב ושיקוף: ${levelNames[level]}`,
      difficulty: level,
      prompt: mirroredAnswer
        ? 'איזו מהצורות היא תמונת מראה של הצורה שבמסגרת (אותו סוג ואותו מילוי)? אפשר גם לסובב אותה.'
        : 'איזו מהצורות היא בדיוק הצורה שבמסגרת (אותו סוג ואותו מילוי) לאחר סיבוב בלבד, וללא שיקוף?',
      question: visual([reference], 'sequence'),
      task,
      correct,
      wrong,
      explanation: `סיבוב רק מסובב את הצורה ואינו הופך את הצדדים שלה, ואילו שיקוף הופך אותם ואי אפשר להגיע אליו בסיבוב בלבד. ${checks.join(' ')}`,
    }, random)
  }
}

type Change = 'kind' | 'fill' | 'turn' | 'flip'

const changeSets: Record<Level, Change[][]> = {
  1: [['kind'], ['fill'], ['turn'], ['flip']],
  2: [['kind', 'fill'], ['turn', 'fill'], ['flip', 'fill'], ['turn', 'kind'], ['flip', 'kind']],
  3: [['turn', 'fill', 'kind'], ['flip', 'fill', 'kind']],
}

function differences(first: SpatialGlyph, second: SpatialGlyph): number {
  const [a, b] = [first, second]
  if (!('fill' in a) || !('fill' in b)) {
    return 99
  }
  let count = (a.kind !== b.kind ? 1 : 0) + (a.fill !== b.fill ? 1 : 0)
  if (isOriented(a) && isOriented(b)) {
    const [oa, ob] = [orientationOf(a), orientationOf(b)]
    count += oa.turns !== ob.turns || oa.mirror !== ob.mirror ? 1 : 0
  }
  return count
}

// Level = how many attributes change from the first shape to the second (kind, fill, turn or flip).
function buildAnalogy(level: Level): Builder {
  return (random, id) => {
    const changes = pick(changeSets[level], random)
    const has = (change: Change) => changes.includes(change)
    const orientationChange = has('turn') || has('flip')
    const oriented = orientationChange || (level < 3 && random() < 0.5)
    const kindPool = oriented ? (orientationChange && (has('flip') || has('kind')) ? chiralKinds : orientedKinds) : plainKinds

    const kindA = pick(kindPool, random)
    const kindB = pick(kindPool.filter((kind) => kind !== kindA), random)
    const fillA = pick(fills, random)
    const fillB = pick(fills.filter((fill) => fill !== fillA), random)
    const kindC = has('kind') ? kindA : pick(kindPool, random)
    const fillC = has('fill') ? fillA : pick(fills, random)

    let first: SpatialGlyph
    let second: SpatialGlyph
    let third: SpatialGlyph
    let correct: SpatialGlyph
    let notApplied: SpatialGlyph[] = []
    const described: string[] = []

    if (has('kind')) {
      described.push(`הצורה הופכת ל${kindNames[kindB]}`)
    }
    if (has('fill')) {
      described.push(`המילוי משתנה ל${fillName(fillB)}`)
    }

    if (!oriented) {
      first = { kind: kindA as PlainGlyph['kind'], fill: fillA }
      second = { kind: (has('kind') ? kindB : kindA) as PlainGlyph['kind'], fill: has('fill') ? fillB : fillA }
      third = { kind: kindC as PlainGlyph['kind'], fill: fillC }
      correct = { kind: (has('kind') ? kindB : kindC) as PlainGlyph['kind'], fill: has('fill') ? fillB : fillC }
      if (has('kind')) {
        notApplied.push({ kind: kindC as PlainGlyph['kind'], fill: (correct as PlainGlyph).fill })
      }
      if (has('fill')) {
        notApplied.push({ kind: (correct as PlainGlyph).kind, fill: fillC })
      }
    } else {
      const startA: Orientation = { turns: int(random, 4), mirror: false }
      let startC: Orientation = { turns: int(random, 4), mirror: false }
      if (orientationChange) {
        while (startC.turns === startA.turns) {
          startC = { turns: int(random, 4), mirror: false }
        }
      }
      const quarter = pick([1, 2, 3], random)
      const change: Orientation = has('flip') ? { turns: 0, mirror: true } : orientationChange ? { turns: quarter, mirror: false } : { turns: 0, mirror: false }
      const startB = composeOrientation(change, startA)
      const resultOrientation = composeOrientation(change, startC)
      const resultKind = (has('kind') ? kindB : kindC) as OrientedGlyph['kind']
      const resultFill = has('fill') ? fillB : fillC

      first = turned(kindA as OrientedGlyph['kind'], fillA, startA)
      second = turned((has('kind') ? kindB : kindA) as OrientedGlyph['kind'], has('fill') ? fillB : fillA, startB)
      third = turned(kindC as OrientedGlyph['kind'], fillC, startC)
      correct = turned(resultKind, resultFill, resultOrientation)
      if (has('kind')) {
        notApplied.push(turned(kindC as OrientedGlyph['kind'], resultFill, resultOrientation))
      }
      if (has('fill')) {
        notApplied.push(turned(resultKind, fillC, resultOrientation))
      }
      if (orientationChange) {
        notApplied.push(turned(resultKind, resultFill, startC))
        described.push(has('flip') ? 'הצורה משתקפת (תמונת מראה ימין־שמאל)' : `הצורה ${turnPhrase(quarter)}`)
      }
    }

    const pool: SpatialGlyph[] = oriented
      ? orientedKinds.flatMap((kind) => fills.flatMap((fill) =>
        (kind === 'arrow' ? [0, 1, 2, 3].map((turns) => ({ turns, mirror: false })) : [0, 1, 2, 3].flatMap((turns) => [{ turns, mirror: false }, { turns, mirror: true }]))
          .map((orientation) => turned(kind, fill, orientation))))
      : plainKinds.flatMap((kind) => fills.map((fill): SpatialGlyph => ({ kind, fill })))
    const correctKey = glyphKey(correct)
    notApplied = notApplied.filter((glyph) => glyphKey(glyph) !== correctKey)
    const rest = shuffle(pool.filter((glyph) => glyphKey(glyph) !== correctKey), random)
      .sort((left, right) => differences(left, correct) - differences(right, correct))
    const seen = new Set<string>()
    const wrong = [...notApplied, ...rest].filter((glyph) => {
      const key = glyphKey(glyph)
      if (seen.has(key)) {
        return false
      }
      seen.add(key)
      return true
    }).slice(0, 7)

    return assemble({
      id,
      skill: `אנלוגיית צורות: ${levelNames[level]}`,
      difficulty: level,
      prompt: 'הצורה השנייה התקבלה מהצורה הראשונה בעזרת שינוי אחד או יותר. בצעו את אותם שינויים על הצורה השלישית. איזו צורה תתקבל?',
      question: visual([first, second, third, { kind: 'missing' }], 'analogy'),
      correct,
      wrong,
      explanation: `מהצורה הראשונה לשנייה: ${described.join('; ')}. מבצעים את אותם שינויים על הצורה השלישית.`,
    }, random)
  }
}

type Spec = { family: string; level: Level; count: number; build: Builder }

const specs: Spec[] = [
  { family: 'latin', level: 1, count: 4, build: buildMatrix(1) },
  { family: 'latin', level: 2, count: 5, build: buildMatrix(2) },
  { family: 'latin', level: 3, count: 5, build: buildMatrix(3) },
  { family: 'dot', level: 1, count: 6, build: buildMovingDot(false) },
  { family: 'dot', level: 2, count: 6, build: buildMovingDot(true) },
  { family: 'turn', level: 1, count: 5, build: buildSequence(1) },
  { family: 'turn', level: 2, count: 5, build: buildSequence(2) },
  { family: 'turn', level: 3, count: 5, build: buildSequence(3) },
  { family: 'odd', level: 1, count: 5, build: buildOdd(1) },
  { family: 'odd', level: 2, count: 5, build: buildOdd(2) },
  { family: 'odd', level: 3, count: 5, build: buildOdd(3) },
  { family: 'flip', level: 1, count: 6, build: buildTransform(1) },
  { family: 'flip', level: 2, count: 6, build: buildTransform(2) },
  { family: 'flip', level: 3, count: 6, build: buildTransform(3) },
  { family: 'analogy', level: 1, count: 6, build: buildAnalogy(1) },
  { family: 'analogy', level: 2, count: 6, build: buildAnalogy(2) },
  { family: 'analogy', level: 3, count: 6, build: buildAnalogy(3) },
]

// Every question is re-solved by an independent solver; anything ambiguous is dropped.
export function generateSpatialQuestions(): Question[] {
  const bank: Question[] = []
  const perFamily: Record<string, number> = {}
  const seen = new Set<string>()

  specs.forEach((spec, specIndex) => {
    let produced = 0

    for (let attempt = 0; produced < spec.count && attempt < 5000; attempt += 1) {
      const random = seededRandom(specIndex * 1_000_003 + attempt * 7919 + 17)
      const number = (perFamily[spec.family] ?? 0) + 1
      const id = `sp-${spec.family}-${String(number).padStart(2, '0')}`
      const question = spec.build(random, id, produced)
      const signature = JSON.stringify([spec.family, question.visual?.cells, question.optionVisuals?.map((option) => option.cells)])

      if (seen.has(signature) || verifySpatialQuestion(question).length > 0) {
        continue
      }
      seen.add(signature)
      perFamily[spec.family] = number
      bank.push(question)
      produced += 1
    }
  })

  return bank
}
