import {
  generateFromFamilies,
  pick,
  shuffleWith,
  type Draft,
  type FamilySpec,
  type Person,
  type Rng,
  people,
} from './generatorUtils'
import {
  antonyms,
  confusableRelations,
  meanings,
  orderAttributes,
  relations,
  subGroupSets,
  wordCategories,
  type OrderAttribute,
} from './verbalData'
import type { Difficulty, Question } from './types'

const sortedKey = (prefix: string, values: Array<string | number>): string =>
  `${prefix}|${values.map(String).sort().join(',')}`

const oddWords = (rng: Rng): Draft | null => {
  const [from, other] = shuffleWith(rng, wordCategories).slice(0, 2)
  const groups = [from.group, other.group]

  if (groups.includes('home') && groups.includes('kitchen')) {
    return null
  }

  const [a, b, c] = shuffleWith(rng, from.items).slice(0, 3)
  const odd = pick(rng, other.items)

  return {
    skill: 'מיון',
    difficulty: from.group === other.group ? 2 : 1,
    prompt: 'איזו מילה אינה שייכת לקבוצה?',
    correct: odd,
    wrong: [a, b, c],
    explanation: `${a}, ${b} ו${c} הם ${from.label}, ואילו המילה "${odd}" שייכת לקבוצה אחרת (${other.label}).`,
    key: sortedKey('odd', [a, b, c, odd]),
  }
}

const oddSubGroup = (rng: Rng): Draft | null => {
  const [from, other] = shuffleWith(rng, pick(rng, subGroupSets))

  if (from.items.length < 3) {
    return null
  }

  const [a, b, c] = shuffleWith(rng, from.items).slice(0, 3)
  const odd = pick(rng, other.items)

  return {
    skill: 'מיון',
    difficulty: 3,
    prompt: 'איזו מילה אינה שייכת לקבוצה?',
    correct: odd,
    wrong: [a, b, c],
    explanation: `${a}, ${b} ו${c} הם ${from.label}, ואילו המילה "${odd}" שייכת ל${other.label}.`,
    key: sortedKey('odd', [a, b, c, odd]),
  }
}

const featureTests: Array<(value: number) => number | boolean> = [
  (value) => value % 2 === 0,
  (value) => String(value).length,
  (value) => value % 3 === 0,
  (value) => value % 4 === 0,
  (value) => value % 5 === 0,
]

// Indexes of numbers that differ from the other three by some simple property.
const lonePropertyOutliers = (values: number[]): Set<number> => {
  const outliers = new Set<number>()

  for (const test of featureTests) {
    const marks = values.map(test)

    marks.forEach((mark, index) => {
      const rest = marks.filter((_, other) => other !== index)

      if (rest.every((item) => item === rest[0]) && mark !== rest[0]) {
        outliers.add(index)
      }
    })
  }

  return outliers
}

const numberDraft = (
  members: number[],
  odd: number,
  difficulty: Difficulty,
  explanation: string,
): Draft | null => {
  const values = [...members, odd]

  if (new Set(values).size !== 4) {
    return null
  }

  const outliers = lonePropertyOutliers(values)

  if ([...outliers].some((index) => index !== 3)) {
    return null
  }

  return {
    skill: 'מיון',
    difficulty,
    prompt: 'איזה מספר אינו שייך לקבוצה?',
    correct: odd,
    wrong: members,
    explanation,
    key: sortedKey('oddnum', values),
  }
}

const oddMultiples = (rng: Rng): Draft | null => {
  const divisor = pick(rng, [3, 4, 6, 7, 8, 9, 11, 12])
  const multiples: number[] = []

  for (let value = divisor * 2; value <= 120; value += divisor) {
    multiples.push(value)
  }

  const members = shuffleWith(rng, multiples).slice(0, 3).sort((left, right) => left - right)
  const odd = 12 + Math.floor(rng() * 109)

  if (odd % divisor === 0) {
    return null
  }

  return numberDraft(
    members,
    odd,
    2,
    `${members.join(', ')} הם כפולות של ${divisor}, ואילו ${odd} אינו מתחלק ב־${divisor}.`,
  )
}

const oddSquares = (rng: Rng): Draft | null => {
  const roots = shuffleWith(rng, [4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 3).sort((left, right) => left - right)
  const members = roots.map((root) => root * root)
  const odd = 15 + Math.floor(rng() * 136)

  if (Number.isInteger(Math.sqrt(odd))) {
    return null
  }

  return numberDraft(
    members,
    odd,
    3,
    `${roots.map((root) => `${root * root} = ${root} × ${root}`).join(', ')} הם מספרים ריבועיים (מכפלה של מספר בעצמו), ואילו ${odd} אינו כזה.`,
  )
}

const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
const oddComposites = [21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 75, 77, 81, 85, 87, 91, 93, 95, 99]

const oddPrimes = (rng: Rng): Draft | null => {
  const members = shuffleWith(rng, primes).slice(0, 3).sort((left, right) => left - right)
  const odd = pick(rng, oddComposites)
  const factor = [3, 5, 7].find((value) => odd % value === 0) as number

  return numberDraft(
    members,
    odd,
    3,
    `${members.join(', ')} הם מספרים ראשוניים, כלומר מתחלקים רק ב־1 ובעצמם. ${odd} מתחלק גם ב־${factor}.`,
  )
}

const sharesWords = (pairs: Array<[string, string]>): boolean => {
  const words = pairs.flatMap((pair) => pair.join(' ').split(' '))

  return new Set(words).size !== words.length
}

const confusable = (first: string, second: string): boolean =>
  confusableRelations.some(([left, right]) => (left === first && right === second) || (left === second && right === first))

const analogy =
  (level: Difficulty) =>
  (rng: Rng): Draft | null => {
    const main = pick(rng, relations.filter((relation) => relation.difficulty === level))
    const [first, second] = shuffleWith(rng, main.pairs).slice(0, 2)
    const chosen: typeof relations = []

    for (const relation of shuffleWith(rng, relations)) {
      if (
        relation.id !== main.id &&
        !confusable(main.id, relation.id) &&
        chosen.every((item) => !confusable(item.id, relation.id)) &&
        chosen.length < 3
      ) {
        chosen.push(relation)
      }
    }

    const distractors = chosen.map((relation) => pick(rng, relation.pairs))

    if (distractors.length < 3 || sharesWords([first, second, ...distractors])) {
      return null
    }

    return {
      skill: 'אנלוגיות',
      difficulty: level,
      prompt: `${first[0]} : ${first[1]} בדומה ל:`,
      correct: `${second[0]} : ${second[1]}`,
      wrong: distractors.map((pair) => `${pair[0]} : ${pair[1]}`),
      explanation: `${main.rule}: ${first[0]} – ${first[1]}, וכך ${second[0]} – ${second[1]}.`,
      key: `analogy|${first.join(':')}|${second.join(':')}`,
    }
  }

type Statement = [higher: number, lower: number]

// All orderings (top to bottom) that agree with every statement.
const consistentOrders = (count: number, statements: Statement[]): number[][] => {
  const orders: number[][] = []

  const extend = (order: number[]) => {
    if (order.length === count) {
      const rank = (index: number) => order.indexOf(index)

      if (statements.every(([higher, lower]) => rank(higher) < rank(lower))) {
        orders.push(order)
      }

      return
    }

    for (let index = 0; index < count; index += 1) {
      if (!order.includes(index)) {
        extend([...order, index])
      }
    }
  }

  extend([])
  return orders
}

const statementText = (rng: Rng, attribute: OrderAttribute, higher: Person, lower: Person): string => {
  if (rng() < 0.5) {
    return `${higher.name} ${attribute.high[higher.female ? 1 : 0]} מ${lower.name}.`
  }

  return `${lower.name} ${attribute.low[lower.female ? 1 : 0]} מ${higher.name}.`
}

const logicChain =
  (count: 3 | 4, ask: 'top' | 'bottom' | 'second', difficulty: Difficulty) =>
  (rng: Rng): Draft | null => {
    const attribute = pick(rng, orderAttributes)
    const cast = shuffleWith(rng, people).slice(0, count)
    const statements: Statement[] = cast.slice(0, -1).map((_, index) => [index, index + 1])
    const orders = consistentOrders(count, statements)
    const position = ask === 'top' ? 0 : ask === 'bottom' ? count - 1 : 1
    const answers = new Set(orders.map((order) => order[position]))

    if (answers.size !== 1) {
      return null
    }

    const answer = cast[[...answers][0]].name
    const texts = shuffleWith(
      rng,
      statements.map(([higher, lower]) => statementText(rng, attribute, cast[higher], cast[lower])),
    )
    const question =
      ask === 'second'
        ? `אם מסדרים את ${count === 4 ? 'ארבעת' : 'שלושת'} הילדים ${attribute.order}, מי נמצא במקום השני?`
        : `מי מהם ${ask === 'top' ? attribute.top : attribute.bottom}?`
    const names = cast.map((person) => person.name)
    const wrongNames = names.filter((name) => name !== answer)

    return {
      skill: 'היגיון מילולי',
      difficulty,
      prompt: `${texts.join(' ')} ${question}`,
      correct: answer,
      wrong: count === 3 ? [...wrongNames, 'לא ניתן לדעת'] : wrongNames,
      explanation: `לפי המשפטים, הסדר ${attribute.order} הוא: ${names.join(', ')}. לכן התשובה היא ${answer}.`,
    }
  }

const logicUnknown = (rng: Rng): Draft | null => {
  const attribute = pick(rng, orderAttributes)
  const cast = shuffleWith(rng, people).slice(0, 3)
  const sharedTop = rng() < 0.5
  const statements: Statement[] = sharedTop
    ? [
        [0, 1],
        [0, 2],
      ]
    : [
        [0, 2],
        [1, 2],
      ]
  const ask = sharedTop ? 'bottom' : 'top'
  const position = sharedTop ? 2 : 0
  const answers = new Set(consistentOrders(3, statements).map((order) => order[position]))

  if (answers.size !== 2) {
    return null
  }

  const texts = shuffleWith(
    rng,
    statements.map(([higher, lower]) => statementText(rng, attribute, cast[higher], cast[lower])),
  )
  const unknownPair = sharedTop ? [cast[1].name, cast[2].name] : [cast[0].name, cast[1].name]

  return {
    skill: 'היגיון מילולי',
    difficulty: 3,
    prompt: `${texts.join(' ')} מי מהם ${ask === 'top' ? attribute.top : attribute.bottom}?`,
    correct: 'לא ניתן לדעת',
    wrong: cast.map((person) => person.name),
    explanation: `אין מידע על היחס בין ${unknownPair[0]} ל${unknownPair[1]}, ולכן לא ניתן לדעת מי מהם ${ask === 'top' ? attribute.top : attribute.bottom}.`,
  }
}

const antonym = (rng: Rng): Draft => {
  const entry = pick(rng, antonyms)

  return {
    skill: 'יחסי מילים',
    difficulty: entry.difficulty,
    prompt: `מהי המילה ההפוכה במשמעותה למילה "${entry.word}"?`,
    correct: entry.answer,
    wrong: entry.wrong,
    explanation: `המשמעות של "${entry.answer}" הפוכה למשמעות של "${entry.word}".`,
  }
}

const meaning = (rng: Rng): Draft => {
  const entry = pick(rng, meanings)

  return {
    skill: 'משמעות מילים',
    difficulty: entry.difficulty,
    prompt: `מה פירוש המילה "${entry.word}"?`,
    correct: entry.answer,
    wrong: entry.wrong,
    explanation: `"${entry.word}" פירושו: ${entry.answer}.`,
  }
}

const families: FamilySpec[] = [
  { build: oddWords, count: 12 },
  { build: oddSubGroup, count: 6 },
  { build: oddMultiples, count: 3 },
  { build: oddSquares, count: 2 },
  { build: oddPrimes, count: 2 },
  { build: analogy(1), count: 11 },
  { build: analogy(2), count: 8 },
  { build: analogy(3), count: 6 },
  { build: logicChain(3, 'top', 1), count: 2 },
  { build: logicChain(3, 'bottom', 1), count: 2 },
  { build: logicChain(4, 'top', 2), count: 3 },
  { build: logicChain(4, 'bottom', 2), count: 2 },
  { build: logicChain(4, 'second', 3), count: 3 },
  { build: logicUnknown, count: 3 },
  { build: antonym, count: 15 },
  { build: meaning, count: 10 },
]

export function generateVerbalQuestions(takenPrompts: ReadonlySet<string>, firstNumber: number): Question[] {
  return generateFromFamilies(families, 'verbal', 'v', firstNumber, takenPrompts, 20240911)
}
