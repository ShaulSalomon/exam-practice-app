import type { Category, Difficulty, Question } from './types'

export type Rng = () => number

export function mulberry32(seed: number): Rng {
  let state = seed >>> 0

  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const randInt = (rng: Rng, min: number, max: number): number =>
  min + Math.floor(rng() * (max - min + 1))

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]

export function shuffleWith<T>(rng: Rng, items: readonly T[]): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(rng() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }

  return result
}

// Keeps math expressions and number lists left-to-right inside Hebrew text.
export const ltr = (text: string | number): string => `\u2066${text}\u2069`

// Levels 1-3 use short wording, so that reading is not what makes a question hard.
export const analogyPrompt = (first: string, second: string, level: Difficulty): string =>
  level <= 3
    ? `${first} : ${second}\nאיזה זוג דומה?`
    : `לאיזה צמד מילים אותה חוקיות כמו ${first} : ${second}?`

export type Person = { name: string; female: boolean }

export const people: readonly Person[] = [
  { name: 'איתי', female: false },
  { name: 'יוסי', female: false },
  { name: 'נועם', female: false },
  { name: 'דן', female: false },
  { name: 'אורי', female: false },
  { name: 'עומר', female: false },
  { name: 'גיל', female: false },
  { name: 'רון', female: false },
  { name: 'נועה', female: true },
  { name: 'מיה', female: true },
  { name: 'דנה', female: true },
  { name: 'תמר', female: true },
  { name: 'שירה', female: true },
  { name: 'יעל', female: true },
  { name: 'רות', female: true },
  { name: 'הילה', female: true },
]

export const byGender = (person: Person, male: string, female: string): string =>
  person.female ? female : male

// A question draft: the correct option and the plausible wrong options (strings or numbers).
export type Draft = {
  skill: string
  difficulty: Difficulty
  prompt: string
  correct: string | number
  wrong: Array<string | number>
  explanation: string
  // Identifies duplicates when the prompt alone does not (defaults to the prompt).
  key?: string
}

// Builds a four-option question. Returns null when there are not enough distinct wrong options.
// Numeric options are sorted ascending; text options are shuffled.
export function assemble(rng: Rng, id: string, category: Category, draft: Draft): Question | null {
  const correct = String(draft.correct)
  const wrong: string[] = []

  for (const item of draft.wrong) {
    const text = String(item)

    const isNumber = /^-?\d+(\.\d+)?%?$/.test(text)
    const invalidNumber = isNumber && !(parseFloat(text) > 0 && Number.isInteger(parseFloat(text)))

    if (text !== correct && !wrong.includes(text) && !invalidNumber) {
      wrong.push(text)
    }
  }

  if (wrong.length < 3) {
    return null
  }

  const chosen = shuffleWith(rng, wrong).slice(0, 3)
  const numeric = /^\d+%?$/.test(correct)
  const options = numeric
    ? [correct, ...chosen].sort((left, right) => parseFloat(left) - parseFloat(right))
    : shuffleWith(rng, [correct, ...chosen])

  return {
    id,
    category,
    skill: draft.skill,
    difficulty: draft.difficulty,
    prompt: draft.prompt,
    options,
    correctIndex: options.indexOf(correct),
    explanation: draft.explanation,
  }
}

export type DraftBuilder = (rng: Rng) => Draft | null

export type FamilySpec = { build: DraftBuilder; count: number }

// Runs every family with its own seeded stream and keeps unique prompts only.
export function generateFromFamilies(
  specs: readonly FamilySpec[],
  category: Category,
  idPrefix: string,
  firstNumber: number,
  takenPrompts: ReadonlySet<string>,
  seedBase: number,
): Question[] {
  const prompts = new Set(takenPrompts)
  const drafts: Question[] = []
  let number = firstNumber

  specs.forEach((spec, index) => {
    const rng = mulberry32(seedBase + index * 7919)
    let made = 0
    let attempts = 0

    while (made < spec.count && attempts < 4000) {
      attempts += 1
      const draft = spec.build(rng)

      if (!draft || prompts.has(draft.key ?? draft.prompt)) {
        continue
      }

      const question = assemble(rng, `${idPrefix}${String(number).padStart(2, '0')}`, category, draft)

      if (question) {
        prompts.add(draft.key ?? draft.prompt)
        drafts.push(question)
        number += 1
        made += 1
      }
    }

    if (made < spec.count) {
      throw new Error(`Family ${index} produced ${made}/${spec.count} questions`)
    }
  })

  return drafts
}
