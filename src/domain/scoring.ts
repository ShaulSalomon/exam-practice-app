import type { Attempt, Category, CompletedAttempt, Question } from './types'

export function completeAttempt(attempt: Attempt, questions: Question[]): CompletedAttempt {
  const questionMap = new Map(questions.map((question) => [question.id, question]))
  const correctCount = attempt.questionIds.reduce((score, questionId) => {
    const question = questionMap.get(questionId)
    return question && attempt.answers[questionId] === question.correctIndex
      ? score + 1
      : score
  }, 0)

  return {
    ...attempt,
    completedAt: Date.now(),
    correctCount,
    totalCount: attempt.questionIds.length,
  }
}

export function getPercentage(correctCount: number, totalCount: number): number {
  if (totalCount === 0) {
    return 0
  }

  return Math.round((correctCount / totalCount) * 100)
}

export function getWeakestCategory(
  attempts: CompletedAttempt[],
  questions: Question[],
): { category: Category; percentage: number } | null {
  if (attempts.length === 0) {
    return null
  }

  const categories: Category[] = ['verbal', 'math', 'spatial']
  const questionMap = new Map(questions.map((question) => [question.id, question]))
  const scores = categories.map((category) => {
    let correct = 0
    let total = 0

    for (const attempt of attempts) {
      for (const questionId of attempt.questionIds) {
        const question = questionMap.get(questionId)
        if (question?.category !== category || attempt.answers[questionId] === undefined) {
          continue
        }

        total += 1
        if (attempt.answers[questionId] === question.correctIndex) {
          correct += 1
        }
      }
    }

    return { category, percentage: getPercentage(correct, total), total }
  })

  const availableScores = scores.filter((score) => score.total > 0)
  if (availableScores.length === 0) {
    return null
  }

  availableScores.sort((left, right) => left.percentage - right.percentage)
  return { category: availableScores[0].category, percentage: availableScores[0].percentage }
}
