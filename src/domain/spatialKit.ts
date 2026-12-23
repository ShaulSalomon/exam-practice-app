import { describeGlyph, glyphKey } from './spatialGlyphs'
import type { Difficulty, Question, SpatialGlyph, SpatialTask, SpatialVisualSpec } from './types'

export type Random = () => number
export type Builder = (random: Random, id: string, index: number) => Question
export type Spec = { family: string; difficulty: Difficulty; count: number; build: Builder }

export function seededRandom(seed: number): Random {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    ;[result[index], result[target]] = [result[target], result[index]]
  }
  return result
}

export function int(random: Random, limit: number): number {
  return Math.floor(random() * limit)
}

export function pick<T>(items: readonly T[], random: Random): T {
  return items[int(random, items.length)]
}

export function visual(cells: SpatialGlyph[], layout: SpatialVisualSpec['layout']): SpatialVisualSpec {
  return { layout, cells, label: cells.map(describeGlyph).join(', ') }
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

export function assemble(parts: Parts, random: Random): Question {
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

// Keeps the first occurrence of each distinct-looking glyph and drops the correct one.
export function distractors(correct: SpatialGlyph, candidates: SpatialGlyph[], count: number): SpatialGlyph[] {
  const seen = new Set([glyphKey(correct)])
  return candidates.filter((glyph) => {
    const key = glyphKey(glyph)
    if (seen.has(key)) {
      return false
    }
    seen.add(key)
    return true
  }).slice(0, count)
}
