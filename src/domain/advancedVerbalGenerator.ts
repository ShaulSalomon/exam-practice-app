import {
  advancedVocabulary,
  hardAnalogies,
  idioms,
  nonsenseWords,
  sentenceCompletions,
  storyContinuations,
  type AuthoredItem,
} from './advancedVerbalData'
import {
  assemble,
  byGender,
  generateFromFamilies,
  mulberry32,
  people,
  pick,
  shuffleWith,
  type Draft,
  type FamilySpec,
  type Person,
  type Rng,
} from './generatorUtils'
import type { Difficulty, Question } from './types'

// Invented nouns, so that real-world knowledge cannot help or mislead.
const terms: Array<[singular: string, plural: string]> = [
  ['דורבל', 'דורבלים'],
  ['פוזם', 'פוזמים'],
  ['קילף', 'קילפים'],
  ['שנדל', 'שנדלים'],
  ['זרבוב', 'זרבובים'],
  ['מנטק', 'מנטקים'],
]

export type Quantifier = 'all' | 'no' | 'some' | 'somenot'
export type Proposition = { q: Quantifier; s: number; p: number }

// A model says which of the 8 regions of a three-circle Venn diagram are inhabited.
const holds = (model: number, { q, s, p }: Proposition): boolean => {
  const regions = [0, 1, 2, 3, 4, 5, 6, 7].filter((region) => model & (1 << region) && region & (1 << s))
  const inside = (region: number) => (region & (1 << p)) !== 0

  if (q === 'all') {
    return regions.every(inside)
  }
  if (q === 'no') {
    return !regions.some(inside)
  }
  return q === 'some' ? regions.some(inside) : !regions.every(inside)
}

// Every term is assumed to have at least one member.
const allModels = Array.from({ length: 256 }, (_, model) => model).filter((model) =>
  [0, 1, 2].every((term) => holds(model, { q: 'some', s: term, p: term })),
)

export function follows(premises: Proposition[], conclusion: Proposition): boolean {
  const models = allModels.filter((model) => premises.every((premise) => holds(model, premise)))

  return models.length > 0 && models.every((model) => holds(model, conclusion))
}

const quantifiers: Quantifier[] = ['all', 'no', 'some', 'somenot']

const syllogism =
  (conclusionKinds: Quantifier[], difficulty: Difficulty) =>
  (rng: Rng): Draft | null => {
    const words = shuffleWith(rng, terms).slice(0, 3)
    const say = ({ q, s, p }: Proposition): string => {
      if (q === 'all') {
        return `כל ה${words[s][1]} הם ${words[p][1]}`
      }
      if (q === 'no') {
        return `אף ${words[s][0]} אינו ${words[p][0]}`
      }
      return `חלק מה${words[s][1]} ${q === 'some' ? 'הם' : 'אינם'} ${words[p][1]}`
    }
    const premise = (first: number, second: number): Proposition => {
      const [s, p] = shuffleWith(rng, [first, second])

      return { q: pick(rng, quantifiers), s, p }
    }
    const premises = [premise(0, 1), premise(1, 2)]
    const candidates = quantifiers.flatMap((q) => [
      { q, s: 0, p: 2 },
      { q, s: 2, p: 0 },
    ])
    // A "some" answer is skipped when the stronger "all" or "none" follows too.
    const valid = shuffleWith(rng, candidates).filter(
      (item) => conclusionKinds.includes(item.q) && follows(premises, item)
        && !(item.q === 'some' && follows(premises, { ...item, q: 'all' }))
        && !(item.q === 'somenot' && follows(premises, { ...item, q: 'no' })),
    )

    if (valid.length === 0) {
      return null
    }

    const correct = valid[0]
    // Includes reversed premises, the most tempting mistake.
    const reversed = premises.map(({ q, s, p }) => ({ q, s: p, p: s }))
    const wrong = shuffleWith(rng, [...reversed, ...candidates]).filter((item) => !follows(premises, item))
    const distinct = [...new Set(wrong.map(say))].slice(0, 3)

    return {
      skill: 'היסק לוגי',
      difficulty,
      prompt: difficulty <= 3
        ? `${premises.map(say).join('.\n')}.\nמה בטוח נכון?`
        : `${premises.map(say).join('. ')}.\nמה נובע מכך בהכרח?`,
      correct: say(correct),
      wrong: distinct,
      explanation: `בכל מצב שמקיים את שני המשפטים מתקיים גם "${say(correct)}". לשאר התשובות אפשר למצוא מצב שמקיים את שני המשפטים אך לא אותן.`,
      key: `syllogism|${premises.map(say).sort().join('|')}`,
    }
  }

type Clue = { text: string; holds: (order: number[]) => boolean }

const permutations = (items: number[]): number[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item) => permutations(items.filter((other) => other !== item)).map((rest) => [item, ...rest]))

// Every statement about the order that can be given as a clue.
const cluesFor = (cast: Person[], short = false): Clue[] => {
  const at = (order: number[], person: number) => order.indexOf(person)
  const last = cast.length - 1
  const clues: Clue[] = []

  cast.forEach((person, a) => {
    const stands = byGender(person, 'עומד', 'עומדת')
    const name = person.name

    clues.push(
      {
        text: short ? `${name} ${byGender(person, 'ראשון או אחרון', 'ראשונה או אחרונה')}` : `${name} ${stands} באחד משני קצות התור`,
        holds: (o) => at(o, a) === 0 || at(o, a) === last,
      },
      {
        text: short ? `${name} לא ${byGender(person, 'ראשון', 'ראשונה')}` : `${name} לא ${stands} ראשון בתור`,
        holds: (o) => at(o, a) !== 0,
      },
      {
        text: short ? `${name} לא ${byGender(person, 'אחרון', 'אחרונה')}` : `${name} לא ${stands} בסוף התור`,
        holds: (o) => at(o, a) !== last,
      },
    )

    cast.forEach((other, b) => {
      if (a === b) {
        return
      }
      clues.push(
        {
          text: short ? `${name} איפשהו לפני ${other.name}` : `${name} ${stands} לפני ${other.name} (לא בהכרח צמוד)`,
          holds: (o) => at(o, a) < at(o, b),
        },
        {
          text: short ? `${name} ממש לפני ${other.name}` : `${name} ${stands} ממש לפני ${other.name}`,
          holds: (o) => at(o, a) + 1 === at(o, b),
        },
      )
      if (a < b) {
        clues.push(
          {
            text: short ? `${name} ליד ${other.name}` : `${name} ו${other.name} עומדים זה ליד זה`,
            holds: (o) => Math.abs(at(o, a) - at(o, b)) === 1,
          },
          {
            text: short ? `${name} לא ליד ${other.name}` : `${name} ו${other.name} אינם עומדים זה ליד זה`,
            holds: (o) => Math.abs(at(o, a) - at(o, b)) > 1,
          },
        )
      }
    })
  })

  return clues
}

// Picks true clues until at most `target` orders remain, then drops the redundant ones.
const buildPuzzle = (rng: Rng, size: number, target: number, short = false) => {
  const cast = shuffleWith(rng, people).slice(0, size)
  const orders = permutations(cast.map((_, index) => index))
  const secret = pick(rng, orders)
  const remaining = (clues: Clue[]) => orders.filter((order) => clues.every((clue) => clue.holds(order)))
  let chosen: Clue[] = []

  for (const clue of shuffleWith(rng, cluesFor(cast, short).filter((item) => item.holds(secret)))) {
    if (remaining(chosen).length <= target) {
      break
    }
    if (remaining([...chosen, clue]).length < remaining(chosen).length) {
      chosen.push(clue)
    }
  }

  for (const clue of [...chosen]) {
    const without = chosen.filter((item) => item !== clue)
    if (remaining(without).length === remaining(chosen).length) {
      chosen = without
    }
  }

  const list = cast.map((person) => person.name).join(', ')
  const intro = short ? `בתור: ${list}.` : `${list} עומדים בתור.`
  const prompt = `${intro}\n${chosen.map((clue) => `• ${clue.text}.`).join('\n')}`

  return { cast, orders, clues: chosen, solutions: remaining(chosen), prompt }
}

const names = (cast: Person[], order: number[]): string => order.map((index) => cast[index].name).join(', ')

const fullOrder = (rng: Rng): Draft | null => {
  const { cast, orders, clues, solutions, prompt } = buildPuzzle(rng, 4, 1, true)

  if (solutions.length !== 1 || clues.length < 2) {
    return null
  }

  // Each wrong order breaks exactly one clue, so all clues must be checked.
  const nearMisses = shuffleWith(rng, orders.filter((order) => clues.filter((clue) => !clue.holds(order)).length === 1))

  return {
    skill: 'חידות סידור',
    difficulty: 3,
    prompt: `${prompt}\nמה הסדר, מהראשון?`,
    correct: names(cast, solutions[0]),
    wrong: nearMisses.slice(0, 3).map((order) => names(cast, order)),
    explanation: `רק הסדר ${names(cast, solutions[0])} מקיים את כל התנאים. כל אחת מהאפשרויות האחרות מפרה לפחות תנאי אחד.`,
  }
}

const places = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי']

const position = (rng: Rng): Draft | null => {
  const { cast, clues, solutions, prompt } = buildPuzzle(rng, 5, 1)

  if (solutions.length !== 1 || clues.length < 3) {
    return null
  }

  const place = 1 + Math.floor(rng() * 3)
  const answer = cast[solutions[0][place]].name

  return {
    skill: 'חידות סידור',
    difficulty: 4,
    prompt: `${prompt}\nמי נמצא במקום ה${places[place]} בתור?`,
    correct: answer,
    wrong: cast.map((person) => person.name).filter((name) => name !== answer),
    explanation: `הסדר היחיד שמקיים את כל התנאים הוא: ${names(cast, solutions[0])}. לכן במקום ה${places[place]} נמצא ${answer}.`,
    key: `position|${prompt}`,
  }
}

const necessarily = (rng: Rng): Draft | null => {
  const { cast, clues, solutions, prompt } = buildPuzzle(rng, 5, 4)

  if (solutions.length < 2 || solutions.length > 4 || clues.length < 3) {
    return null
  }

  const given = new Set(clues.map((clue) => clue.text))
  const statements = shuffleWith(rng, cluesFor(cast).filter((clue) => !given.has(clue.text)))
  const correct = statements.find((clue) => solutions.every(clue.holds))
  const wrong = statements.filter((clue) => !solutions.every(clue.holds) && solutions.some(clue.holds)).slice(0, 3)

  if (!correct) {
    return null
  }

  return {
    skill: 'חידות סידור',
    difficulty: 5,
    prompt: `${prompt}\nאיזו טענה נכונה בהכרח?`,
    correct: correct.text,
    wrong: wrong.map((clue) => clue.text),
    explanation: `הסדרים האפשריים הם: ${solutions.map((order) => `(${names(cast, order)})`).join(', ')}. רק "${correct.text}" נכונה בכולם.`,
  }
}

const families: FamilySpec[] = [
  { build: fullOrder, count: 8 },
  { build: position, count: 10 },
  { build: necessarily, count: 8 },
  { build: syllogism(['all'], 3), count: 3 },
  { build: syllogism(['no'], 3), count: 3 },
  { build: syllogism(['some'], 4), count: 8 },
  { build: syllogism(['somenot'], 5), count: 8 },
]

const authored: Array<[skill: string, items: AuthoredItem[]]> = [
  ['השלמת משפטים', sentenceCompletions],
  ['מילת תפל', nonsenseWords],
  ['המשך סיפור', storyContinuations],
  ['ניבים', idioms],
  ['אנלוגיות', hardAnalogies],
  ['אוצר מילים', advancedVocabulary],
]

export function generateAdvancedVerbalQuestions(takenPrompts: ReadonlySet<string>): Question[] {
  const rng = mulberry32(20261202)
  let number = 0
  const written = authored.flatMap(([skill, items]) =>
    items.map(([difficulty, prompt, correct, wrong, explanation]) => {
      number += 1
      return assemble(rng, `vw-${String(number).padStart(2, '0')}`, 'verbal', {
        skill,
        difficulty,
        prompt,
        correct,
        wrong,
        explanation,
      }) as Question
    }),
  )

  return [...written, ...generateFromFamilies(families, 'verbal', 'va-', 1, takenPrompts, 20261203)]
}
