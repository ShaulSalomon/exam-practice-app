import type { Category, Difficulty, DifficultyRange, Question } from './types'

export const difficultyNames: Record<Difficulty, string> = {
  1: 'בסיסית',
  2: 'בינונית',
  3: 'מאתגרת',
  4: 'מתקדמת',
  5: 'אלופים',
}

export const allDifficulties: DifficultyRange = { min: 1, max: 5 }

function shuffle<T>(items: T[]): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }

  return result
}

// Random order that takes one question of every skill before repeating a skill.
function spreadSkills(pool: Question[]): Question[] {
  const used = new Map<string, number>()

  return shuffle(pool)
    .map((question) => {
      const turn = used.get(question.skill) ?? 0
      used.set(question.skill, turn + 1)
      return { question, turn }
    })
    .sort((left, right) => left.turn - right.turn)
    .map((item) => item.question)
}

// Takes questions evenly from each difficulty level, then orders them from easy to hard.
// The levels are visited in random order so that no level always gets the leftover questions.
function pickByDifficulty(pool: Question[], count: number): Question[] {
  const levels = shuffle([1, 2, 3, 4, 5]).map((level) => spreadSkills(pool.filter((question) => question.difficulty === level)))
  const picked: Question[] = []

  while (picked.length < count && levels.some((level) => level.length > 0)) {
    for (const level of levels) {
      if (picked.length < count && level.length > 0) {
        picked.push(level.shift() as Question)
      }
    }
  }

  return picked.sort((left, right) => left.difficulty - right.difficulty)
}

export function selectQuestions(
  allQuestions: Question[],
  category: Category | 'mixed',
  count: number,
  range: DifficultyRange = allDifficulties,
): Question[] {
  const inRange = allQuestions.filter((question) => question.difficulty >= range.min && question.difficulty <= range.max)

  if (category !== 'mixed') {
    return pickByDifficulty(inRange.filter((question) => question.category === category), count)
  }

  const categories: Category[] = ['verbal', 'math', 'spatial']
  const baseCount = Math.floor(count / categories.length)
  const remainder = count % categories.length
  const pools = categories.map((item) => inRange.filter((question) => question.category === item))
  const shares = pools.map((pool, index) => Math.min(pool.length, baseCount + (index < remainder ? 1 : 0)))
  let missing = count - shares.reduce((sum, share) => sum + share, 0)

  // A category that runs short hands the rest of its share to the others.
  for (let index = 0; missing > 0 && pools.some((pool, item) => shares[item] < pool.length); index = (index + 1) % pools.length) {
    if (shares[index] < pools[index].length) {
      shares[index] += 1
      missing -= 1
    }
  }

  const selected = pools.flatMap((pool, index) => pickByDifficulty(pool, shares[index]))

  return shuffle(selected).sort((left, right) => left.difficulty - right.difficulty)
}
