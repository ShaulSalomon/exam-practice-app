import { categoryLabels, questions } from '../domain/questions'
import { questionTypes } from '../domain/questionTypes'
import { difficultyNames } from '../domain/selection'

// Questions above this level are meant for strong readers and stay without niqqud.
export const MAX_NIQQUD_LEVEL = 3

// Every text that can be shown with niqqud. UI texts are the literals of the t('...') calls in `uiCode`.
export function niqqudSources(uiCode: string): string[] {
  const interfaceTexts = [
    ...Array.from(uiCode.matchAll(/\bt\(\s*'([^'\\]*)'/g), (match) => match[1]),
    ...Object.values(categoryLabels),
    ...Object.values(difficultyNames),
    ...questionTypes.map((type) => type.label),
  ]

  const questionTexts = questions
    .filter((question) => question.difficulty <= MAX_NIQQUD_LEVEL)
    .flatMap((question) => [
      question.prompt,
      question.explanation,
      // Drawn options are never shown as text.
      ...(question.optionVisuals ? [] : question.options),
    ])

  return [...new Set([...interfaceTexts, ...questionTexts].filter((text) => /[\u05D0-\u05EA]/.test(text)))]
}
