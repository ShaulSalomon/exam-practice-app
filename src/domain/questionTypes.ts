import type { Category, Question } from './types'

export type QuestionType = {
  id: string
  category: Category
  label: string
  // Question skills of this type, without the ": level" suffix.
  skills: string[]
}

export const questionTypes: QuestionType[] = [
  { id: 'analogies', category: 'verbal', label: 'אנלוגיות', skills: ['אנלוגיות', 'יחסי מילים'] },
  { id: 'sorting', category: 'verbal', label: 'מיון ויוצא דופן', skills: ['מיון'] },
  { id: 'vocabulary', category: 'verbal', label: 'אוצר מילים', skills: ['אוצר מילים', 'משמעות מילים', 'משמעות בהקשר'] },
  { id: 'idioms', category: 'verbal', label: 'ניבים', skills: ['ניבים'] },
  { id: 'sentences', category: 'verbal', label: 'משפטים והבנה', skills: ['השלמת משפטים', 'המשך סיפור', 'מילת תפל', 'הבנת משפט'] },
  { id: 'logic', category: 'verbal', label: 'היגיון והסקת מסקנות', skills: ['היגיון מילולי', 'היסק לוגי', 'הסקת מסקנה'] },
  { id: 'ordering', category: 'verbal', label: 'חידות סידור', skills: ['חידות סידור'] },

  { id: 'series', category: 'math', label: 'סדרות וחוקיות', skills: ['סדרות', 'חוקיות בטבלה'] },
  { id: 'operation', category: 'math', label: 'פעולה מוגדרת', skills: ['פעולה מוגדרת'] },
  { id: 'fractions', category: 'math', label: 'שברים ואחוזים', skills: ['שברים', 'אחוזים'] },
  { id: 'word-problems', category: 'math', label: 'בעיות, יחסים וממוצע', skills: ['בעיות', 'גיל ומספרים', 'יחסים', 'חקר מידע'] },
  { id: 'motion', category: 'math', label: 'תנועה והספק', skills: ['תנועה', 'הספק'] },
  { id: 'geometry', category: 'math', label: 'גיאומטריה', skills: ['גיאומטריה'] },
  { id: 'probability', category: 'math', label: 'הסתברות וצירופים', skills: ['הסתברות', 'צירופים'] },
  { id: 'numbers', category: 'math', label: 'תכונות מספרים ושאריות', skills: ['מה נכון בהכרח', 'חלוקה ושאריות'] },

  { id: 'matrix', category: 'spatial', label: 'מטריצות צורות', skills: ['מטריצה'] },
  { id: 'lines', category: 'spatial', label: 'מטריצות קווים', skills: ['מטריצת חיבור וחיסור קווים', 'מטריצת קווים ונקודות'] },
  { id: 'sequence', category: 'spatial', label: 'סדרות צורות', skills: ['סדרה'] },
  { id: 'odd', category: 'spatial', label: 'צורה שונה', skills: ['צורה שונה'] },
  { id: 'rotation', category: 'spatial', label: 'סיבוב ושיקוף', skills: ['סיבוב ושיקוף'] },
  { id: 'shape-analogy', category: 'spatial', label: 'אנלוגיות צורות', skills: ['אנלוגיית צורות'] },
  { id: 'folding', category: 'spatial', label: 'קיפול וניקוב נייר', skills: ['קיפול וניקוב נייר'] },
  { id: 'cube', category: 'spatial', label: 'פריסות קובייה', skills: ['פריסת קובייה'] },
]

export function typeOf(question: Question): QuestionType | undefined {
  const skill = question.skill.split(':')[0]

  return questionTypes.find((type) => type.category === question.category && type.skills.includes(skill))
}

export function filterByTypes(questions: Question[], disabled: ReadonlySet<string>): Question[] {
  return questions.filter((question) => !disabled.has(typeOf(question)?.id ?? ''))
}

// Ignores unknown ids, and re-enables a category that would be left with no type at all.
export function sanitizeDisabledTypes(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  const known = questionTypes.filter((type) => value.includes(type.id))

  return known
    .filter((type) => questionTypes.some((other) => other.category === type.category && !value.includes(other.id)))
    .map((type) => type.id)
}
