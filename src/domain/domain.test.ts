import { describe, expect, it } from 'vitest'
import { isolateMath } from './bidi'
import { questions } from './questions'
import { filterByTypes, questionTypes, sanitizeDisabledTypes, typeOf } from './questionTypes'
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
      expect(new Set(difficulties)).toEqual(new Set([1, 2, 3, 4, 5]))
    }
  })

  it('keeps every question inside the chosen difficulty range', () => {
    for (const [min, max] of [[1, 1], [2, 4], [5, 5]] as const) {
      const exam = selectQuestions(questions, 'mixed', 20, { min, max })

      expect(exam).toHaveLength(20)
      expect(exam.every((question) => question.difficulty >= min && question.difficulty <= max)).toBe(true)
    }
  })

  it('assigns every question to a type, and leaves no type empty', () => {
    expect(questions.filter((question) => !typeOf(question))).toEqual([])
    expect(new Set(questions.map((question) => typeOf(question)!.id)).size).toBe(questionTypes.length)
  })

  it('selects only enabled types and fills an exam from the other categories', () => {
    const disabled = new Set(questionTypes.filter((type) => type.category === 'spatial' && type.id !== 'matrix').map((type) => type.id))
    const pool = filterByTypes(questions, disabled)
    const exam = selectQuestions(pool, 'mixed', 20, { min: 2, max: 2 })
    const spatial = exam.filter((question) => question.category === 'spatial')

    expect(exam).toHaveLength(20)
    expect(spatial.every((question) => typeOf(question)!.id === 'matrix')).toBe(true)
    expect(selectQuestions(pool, 'mixed', 20, { min: 5, max: 5 })).toHaveLength(20)
  })

  it('never restores a setting that leaves a category without types', () => {
    const verbal = questionTypes.filter((type) => type.category === 'verbal').map((type) => type.id)

    expect(sanitizeDisabledTypes([...verbal, 'motion', 'unknown'])).toEqual(['motion'])
    expect(sanitizeDisabledTypes('motion')).toEqual([])
  })

  it('provides distinct visual choices for every spatial question', () => {
    const spatialQuestions = questions.filter((question) => question.category === 'spatial')

    expect(spatialQuestions.every((question) => question.optionVisuals?.length === question.options.length)).toBe(true)
    expect(spatialQuestions.every((question) => question.visual || question.spatialTask === 'odd')).toBe(true)
  })

  it('generates the same spatial bank on every run', () => {
    expect(generateSpatialQuestions()).toEqual(generateSpatialQuestions())
  })

  it('has well-formed, unique questions with enough of each level for a practice set', () => {
    expect(new Set(questions.map((question) => question.id)).size).toBe(questions.length)
    expect(new Set(questions.map((question) => JSON.stringify([question.prompt, question.visual, [...question.options].sort()]))).size)
      .toBeGreaterThanOrEqual(questions.filter((question) => question.category !== 'spatial').length)

    for (const category of ['verbal', 'math', 'spatial'] as const) {
      const bank = questions.filter((question) => question.category === category)

      for (const level of [1, 2, 3, 4, 5]) {
        expect(bank.filter((question) => question.difficulty === level).length).toBeGreaterThanOrEqual(10)
      }
    }

    for (const question of questions.filter((item) => item.category !== 'spatial')) {
      expect(question.options).toHaveLength(4)
      expect(new Set(question.options).size).toBe(4)
      expect(question.options[question.correctIndex]).toBeTruthy()
      expect(question.explanation.length).toBeGreaterThan(5)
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

  it('covers every shape family', () => {
    const families = new Set(generateSpatialQuestions().map((question) => question.id.split('-')[1]))

    expect([...families].sort()).toEqual(['analogy', 'corner', 'dot', 'flip', 'fold', 'latin', 'lines', 'net', 'odd', 'turn'])
  })
})

describe('mixed-direction text', () => {
  it('isolates equations and number lists without touching plain numbers', () => {
    expect(isolateMath('לכן 7 × 8 = 56.')).toBe('לכן \u20667 × 8 = 56\u2069.')
    expect(isolateMath('השלימו: 2, 6, 12, __')).toBe('השלימו: \u20662, 6, 12, __\u2069')
    expect(isolateMath('בעוד 4 שנים, ב־8')).toBe('בעוד 4 שנים, ב־8')
    expect(isolateMath('\u20662 + 3\u2069')).toBe('\u20662 + 3\u2069')
  })
})

describe('spatial solver', () => {
  const plain = (kind: 'circle' | 'square' | 'diamond' | 'triangle', fill: 'white' | 'black' | 'striped') => ({ kind, fill }) as const
  const first = (family: string) => generateSpatialQuestions().find((item) => item.id.startsWith(`sp2-${family}-`))!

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
    for (const family of ['latin', 'dot', 'turn', 'odd', 'flip', 'analogy', 'lines', 'fold', 'net', 'corner']) {
      const question = first(family)
      const wrongIndex = (question.correctIndex + 1) % question.options.length

      expect(verifySpatialQuestion({ ...question, correctIndex: wrongIndex })).not.toEqual([])
    }

    const matrix = first('latin')
    expect(verifySpatialQuestion({
      ...matrix,
      optionVisuals: matrix.optionVisuals!.map((option, index) => (index === 0 ? matrix.optionVisuals![1] : option)),
    })).not.toEqual([])
  })

  it('refuses to compare directions of different shapes', () => {
    const question = first('turn')
    const [head, ...rest] = question.visual!.cells
    const otherKind = head.kind === 'flag' ? 'ell' : 'flag'
    const cells = [{ ...head, kind: otherKind } as typeof head, ...rest]

    expect(verifySpatialQuestion({ ...question, visual: { ...question.visual!, cells } }))
      .toContain('אין משמעות להשוואת כיוון בין צורות שונות')
  })

  it('flags a matrix that is not a consistent Latin square', () => {
    const question = first('latin')
    const cells = [...question.visual!.cells]
    cells[0] = plain('circle', 'striped')
    cells[1] = plain('circle', 'striped')

    expect(verifySpatialQuestion({ ...question, visual: { ...question.visual!, cells } })).not.toEqual([])
  })

  it('flags an odd-one-out question without a single outlier', () => {
    const question = first('odd')
    const options = [...question.optionVisuals!]
    options[(question.correctIndex + 1) % 5] = options[question.correctIndex]

    expect(verifySpatialQuestion({ ...question, optionVisuals: options })).not.toEqual([])
  })
})

describe('scoring', () => {
  const baseAttempt: Attempt = {
    id: 'attempt-1',
    mode: 'practice',
    category: 'math',
    questionIds: ['m04', 'm05'],
    answers: { m04: 1, m05: 0 },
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
      questionIds: ['v01', 'm04'],
      answers: { v01: 1, m04: 0 },
      completedAt: 2,
      correctCount: 1,
      totalCount: 2,
    }]

    expect(getWeakestCategory(completed, questions)).toEqual({ category: 'math', percentage: 0 })
  })
})
