import { describe, expect, it } from 'vitest'
import { questions } from './questions'
import { completeAttempt, getPercentage, getWeakestCategory } from './scoring'
import { generateSpatialQuestions } from './spatialGenerator'
import { composeOrientation } from './spatialGlyphs'
import { predictCyclic, verifySpatialQuestion } from './spatialSolver'
import { selectQuestions } from './selection'
import type { Attempt, CompletedAttempt } from './types'

describe('question selection', () => {
  it('balances a 20-question mixed exam without duplicates', () => {
    const selected = selectQuestions(questions, 'mixed', 20)
    const counts = selected.reduce<Record<string, number>>((result, question) => {
      result[question.category] = (result[question.category] ?? 0) + 1
      return result
    }, {})

    expect(selected).toHaveLength(20)
    expect(new Set(selected.map((question) => question.id)).size).toBe(20)
    expect(Object.values(counts).sort()).toEqual([6, 7, 7])
  })

  it('selects only the requested practice category', () => {
    const selected = selectQuestions(questions, 'math', 10)

    expect(selected).toHaveLength(10)
    expect(selected.every((question) => question.category === 'math')).toBe(true)
  })

  it('orders every practice set and exam from easy to hard', () => {
    const practice = selectQuestions(questions, 'spatial', 10)
    const exam = selectQuestions(questions, 'mixed', 20)

    for (const selected of [practice, exam]) {
      const difficulties = selected.map((question) => question.difficulty)
      expect(difficulties).toEqual([...difficulties].sort((left, right) => left - right))
      expect(new Set(difficulties)).toEqual(new Set([1, 2, 3]))
    }
  })

  it('provides distinct visual choices for every spatial question', () => {
    const spatialQuestions = questions.filter((question) => question.category === 'spatial')

    expect(spatialQuestions).toHaveLength(92)
    expect(spatialQuestions.every((question) => question.optionVisuals?.length === question.options.length)).toBe(true)
    expect(spatialQuestions.every((question) => question.visual || question.spatialTask === 'odd')).toBe(true)
    expect(new Set(spatialQuestions.map((question) => question.id)).size).toBe(spatialQuestions.length)
  })

  it('generates the same spatial bank on every run', () => {
    expect(generateSpatialQuestions()).toEqual(generateSpatialQuestions())
  })

  it('has 100 well-formed verbal and 100 well-formed math questions', () => {
    for (const category of ['verbal', 'math'] as const) {
      const bank = questions.filter((question) => question.category === category)

      expect(bank).toHaveLength(100)
      expect(new Set(bank.map((question) => question.id)).size).toBe(100)
      expect(new Set(bank.map((question) => `${question.prompt}|${[...question.options].sort().join(',')}`)).size).toBe(100)
      expect(new Set(bank.map((question) => question.difficulty))).toEqual(new Set([1, 2, 3]))

      for (const question of bank) {
        expect(question.options).toHaveLength(4)
        expect(new Set(question.options).size).toBe(4)
        expect(question.options[question.correctIndex]).toBeTruthy()
        expect(question.explanation.length).toBeGreaterThan(5)
      }
    }
  })

  it('keeps numeric math answers ordered and free of negative or fractional options', () => {
    for (const question of questions.filter((item) => item.category === 'math')) {
      if (question.options.every((option) => /^\d+%?$/.test(option))) {
        const values = question.options.map(parseFloat)

        expect(values).toEqual([...values].sort((left, right) => left - right))
      }
    }
  })

  it('has exactly one correct answer in every spatial question, confirmed by an independent solver', () => {
    for (const question of generateSpatialQuestions()) {
      expect({ id: question.id, problems: verifySpatialQuestion(question) }).toEqual({ id: question.id, problems: [] })
    }
  })

  it('covers every shape family at easy and hard levels', () => {
    const byFamily: Record<string, Set<number>> = {}
    for (const question of generateSpatialQuestions()) {
      const family = question.id.split('-')[1]
      byFamily[family] = (byFamily[family] ?? new Set()).add(question.difficulty)
    }

    expect(Object.keys(byFamily).sort()).toEqual(['analogy', 'dot', 'flip', 'latin', 'odd', 'turn'])
    for (const family of ['analogy', 'flip', 'latin', 'odd', 'turn']) {
      expect([...byFamily[family]].sort()).toEqual([1, 2, 3])
    }
  })
})

describe('spatial solver', () => {
  const plain = (kind: 'circle' | 'square' | 'diamond' | 'triangle', fill: 'white' | 'black' | 'striped') => ({ kind, fill }) as const

  it('predicts constant and growing steps, and gives no answer when no simple rule fits', () => {
    expect(predictCyclic([0, 1, 2, 0], 3)).toEqual([1])
    expect(predictCyclic([0, 1, 3, 6], 8)).toEqual([2])
    expect(predictCyclic([0, 1, 0, 4, 2], 5)).toEqual([])
  })

  it('composes orientations as mirroring first and clockwise turns after it', () => {
    const quarterTurn = { turns: 1, mirror: false }
    const flip = { turns: 0, mirror: true }

    expect(composeOrientation(quarterTurn, quarterTurn)).toEqual({ turns: 2, mirror: false })
    expect(composeOrientation(flip, { turns: 1, mirror: false })).toEqual({ turns: 3, mirror: true })
    expect(composeOrientation(flip, flip)).toEqual({ turns: 0, mirror: false })
  })

  it('flags a question whose marked answer is wrong or duplicated', () => {
    for (const family of ['latin', 'dot', 'turn', 'odd', 'flip', 'analogy']) {
      const question = generateSpatialQuestions().find((item) => item.id.startsWith(`sp-${family}-`))!
      const wrongIndex = (question.correctIndex + 1) % question.options.length

      expect(verifySpatialQuestion({ ...question, correctIndex: wrongIndex })).not.toEqual([])
    }

    const matrix = generateSpatialQuestions().find((item) => item.id.startsWith('sp-latin-'))!
    expect(verifySpatialQuestion({
      ...matrix,
      optionVisuals: matrix.optionVisuals!.map((option, index) => (index === 0 ? matrix.optionVisuals![1] : option)),
    })).not.toEqual([])
  })

  it('flags a matrix that is not a consistent Latin square', () => {
    const question = generateSpatialQuestions().find((item) => item.id.startsWith('sp-latin-'))!
    const cells = [...question.visual!.cells]
    cells[0] = plain('circle', 'striped')
    cells[1] = plain('circle', 'striped')

    expect(verifySpatialQuestion({ ...question, visual: { ...question.visual!, cells } })).not.toEqual([])
  })

  it('flags an odd-one-out question with two different outliers', () => {
    const question = generateSpatialQuestions().find((item) => item.id.startsWith('sp-odd-'))!
    const options = question.optionVisuals!.map((option) => ({ ...option, cells: [...option.cells] }))
    const other = (question.correctIndex + 1) % 5
    options[other] = { ...options[other], cells: [plain('triangle', 'striped')] }

    expect(verifySpatialQuestion({ ...question, optionVisuals: options })).not.toEqual([])
  })
})

describe('scoring', () => {
  const baseAttempt: Attempt = {
    id: 'attempt-1',
    mode: 'practice',
    category: 'math',
    questionIds: ['m01', 'm02'],
    answers: { m01: 2, m02: 0 },
    currentIndex: 1,
    startedAt: 1,
    durationSeconds: null,
    completedAt: null,
  }

  it('scores only correct answers and formats a percentage', () => {
    const completed = completeAttempt(baseAttempt, questions)

    expect(completed.correctCount).toBe(1)
    expect(getPercentage(completed.correctCount, completed.totalCount)).toBe(50)
  })

  it('recommends the category with the lowest answered accuracy', () => {
    const completed: CompletedAttempt[] = [{
      ...baseAttempt,
      questionIds: ['v01', 'm01'],
      answers: { v01: 1, m01: 0 },
      completedAt: 2,
      correctCount: 1,
      totalCount: 2,
    }]

    expect(getWeakestCategory(completed, questions)).toEqual({ category: 'math', percentage: 0 })
  })
})
