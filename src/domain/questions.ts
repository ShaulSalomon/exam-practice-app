import { generateAdvancedMathQuestions } from './advancedMathGenerator'
import { generateAdvancedVerbalQuestions } from './advancedVerbalGenerator'
import { analogyPrompt } from './generatorUtils'
import { generateMathQuestions } from './mathGenerator'
import { generateSpatialQuestions } from './spatialGenerator'
import { generateVerbalQuestions } from './verbalGenerator'
import type { Category, Difficulty, Question } from './types'

const q = (
  id: string,
  category: Category,
  skill: string,
  difficulty: Difficulty,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  explanation: string,
): Question => ({ id, category, skill, difficulty, prompt, options, correctIndex, explanation })

const authoredQuestions: Question[] = [
  q('v01', 'verbal', 'אנלוגיות', 1, analogyPrompt('דף', 'ספר'), ['צלחת : מטבח', 'אבן : חומה', 'מפתח : מנעול', 'מים : בקבוק'], 1, 'כשם שכמה דפים מרכיבים ספר, כמה אבנים מרכיבות חומה.'),
  q('v03', 'verbal', 'יחסי מילים', 1, 'איזו מילה משלימה את הצמד "יום : ___" באותה חוקיות כמו שקט : רעש?', ['שמש', 'בוקר', 'לילה', 'אור'], 2, 'בין זוגות המילים קיים יחס של הפכים.'),
  q('v05', 'verbal', 'הבנת משפט', 2, 'כל הספסלים בגן צבועים. הדבר האדום הוא ספסל. מה אפשר לדעת בוודאות?', ['הדבר נמצא בגן', 'כל הספסלים אדומים', 'הדבר האדום צבוע', 'אין ספסלים אחרים'], 2, 'אם הדבר האדום הוא ספסל וכל הספסלים צבועים, הוא בהחלט צבוע.'),
  q('v06', 'verbal', 'מיון', 1, 'איזו מילה אינה שייכת לקבוצה?', ['תפוח', 'בננה', 'גזר', 'אפרסק'], 2, 'תפוח, בננה ואפרסק הם פירות; גזר הוא ירק שורש.'),
  q('v07', 'verbal', 'היגיון מילולי', 3, 'אם אף תלמיד שלא קרא את ההוראות לא הצליח במשימה, ורוני הצליח, מה נכון?', ['רוני קרא את ההוראות', 'כל מי שקרא הצליח', 'רוני לא קרא', 'המשימה הייתה קלה'], 0, 'הקביעה המקורית אומרת שמי שלא קרא לא הצליח. הצלחתו של רוני שוללת את האפשרות שלא קרא.'),
  q('v08', 'verbal', 'משמעות בהקשר', 1, 'מה פירוש המילה "עוקב" במשפט: "המחקר עוקב אחר שינויי הטמפרטורה"?', ['מפגע', 'בוחר', 'מאחר', 'בוחן במשך הזמן'], 3, 'בהקשר זה "עוקב אחר" פירושו בוחן או מתעד לאורך זמן.'),
  q('v09', 'verbal', 'אנלוגיות', 3, 'איזו מילה משלימה את הצמד "שאלה : ___" באותה חוקיות כמו סיבה : תוצאה?', ['תשובה', 'מילה', 'טעות', 'רעיון'], 0, 'בזוג הראשון הסיבה יוצרת תוצאה; בשאלה נוצרת או מבוקשת תשובה.'),
  q('v10', 'verbal', 'הסקת מסקנה', 3, 'נועה אינה יושבת ליד דן. דן יושב ליד רות. רות יושבת ליד נועה. מי יושב/ת באמצע?', ['נועה', 'דן', 'רות', 'לא ניתן לדעת'], 2, 'רות סמוכה גם לדן וגם לנועה, ולכן היא האמצעית כאשר השלושה בשורה.'),

  q('m04', 'math', 'חקר מידע', 1, 'בקבוצה 24 תלמידים. רבע מהם מרכיבים משקפיים. לכמה תלמידים יש משקפיים?', ['4', '6', '8', '12'], 1, 'רבע מ־24 הוא 24 מחולק ב־4, כלומר 6.'),
  q('m05', 'math', 'גיל ומספרים', 2, 'יוסי צעיר מאחותו ב־8 שנים. בעוד ארבע שנים יהיה יוסי בן 22. בת כמה אחותו היום?', ['18', '22', '26', '30'], 2, 'יוסי בן 18 היום. אחותו מבוגרת ממנו ב־8 שנים, ולכן היא בת 26.'),
  q('m07', 'math', 'יחסים', 2, 'במערב יש 3 כדורים כחולים לכל 5 אדומים. אם יש 20 כדורים אדומים, כמה כחולים?', ['8', '10', '12', '15'], 2, 'היחס נשמר, 20 גדול פי 4 מ־5, ולכן 3 × 4 = 12.'),
  q('m08', 'math', 'אחוזים', 2, 'מחיר משחק ירד מ־80 שקלים ל־60 שקלים. בכמה אחוזים ירד המחיר?', ['20%', '25%', '30%', '40%'], 1, 'ההנחה היא 20 שקלים, שהם 20 מתוך 80, כלומר 25%.'),
  q('m09', 'math', 'סדרות', 2, 'השלימו: 2, 6, 12, 20, __', ['28', '30', '32', '36'], 1, 'ההפרשים הם 4, 6, 8, ולכן ההפרש הבא הוא 10: 20 + 10 = 30.'),
  q('m10', 'math', 'בעיות', 2, 'לאילן 48 מדבקות. הוא נתן למחצית ממספרן לאחותו, ואז חילק בשווה את הנותרות ל־4 חברים. כמה קיבל כל חבר?', ['6', '8', '12', '24'], 0, 'הוא נתן חצי, ונשארו 24. חלוקה ב־4 נותנת 6 לכל חבר.'),
]

const authoredPrompts = new Set(authoredQuestions.map((question) => question.prompt))

export const questions: Question[] = [
  ...authoredQuestions,
  ...generateVerbalQuestions(authoredPrompts),
  ...generateAdvancedVerbalQuestions(authoredPrompts),
  ...generateMathQuestions(authoredPrompts),
  ...generateAdvancedMathQuestions(authoredPrompts),
  ...generateSpatialQuestions(),
]

export const categoryLabels: Record<Category, string> = {
  verbal: 'חשיבה מילולית',
  math: 'חשיבה מתמטית',
  spatial: 'חשיבה צורנית',
}
