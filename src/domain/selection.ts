import type { Category, Question } from './types'

function shuffle<T>(items: T[]): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }

  return result
}

// Takes questions evenly from each difficulty level, then orders them from easy to hard.
function pickByDifficulty(pool: Question[], count: number): Question[] {
  const levels = [1, 2, 3].map((level) => shuffle(pool.filter((question) => question.difficulty === level)))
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
): Question[] {
  if (category !== 'mixed') {
    return pickByDifficulty(allQuestions.filter((question) => question.category === category), count)
  }

  const categories: Category[] = ['verbal', 'math', 'spatial']
  const baseCount = Math.floor(count / categories.length)
  const remainder = count % categories.length
  const selected = categories.flatMap((item, categoryIndex) =>
    pickByDifficulty(
      allQuestions.filter((question) => question.category === item),
      baseCount + (categoryIndex < remainder ? 1 : 0),
    ),
  )

  return shuffle(selected).sort((left, right) => left.difficulty - right.difficulty)
}
