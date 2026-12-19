import type { Difficulty } from './types'

export type WordCategory = {
  label: string
  group: string
  items: string[]
}

// Categories are disjoint. Categories in the same group are related, which makes the odd-one-out harder.
export const wordCategories: WordCategory[] = [
  { label: 'פירות', group: 'food', items: ['תפוח', 'בננה', 'אפרסק', 'ענבים', 'תפוז', 'שזיף', 'אגס', 'דובדבן'] },
  { label: 'ירקות', group: 'food', items: ['גזר', 'חסה', 'בצל', 'כרוב', 'סלק', 'ברוקולי', 'כרובית', 'צנון'] },
  { label: 'יונקים', group: 'animals', items: ['כלב', 'חתול', 'סוס', 'פרה', 'פיל', 'ארנב', 'כבשה', 'אריה'] },
  { label: 'ציפורים', group: 'animals', items: ['יונה', 'נשר', 'ינשוף', 'תוכי', 'ברווז', 'עורב', 'חסידה', 'שחף'] },
  { label: 'דגים', group: 'animals', items: ['סלמון', 'טונה', 'קרפיון', 'בורי', 'מושט', 'הרינג'] },
  { label: 'כלי נגינה', group: 'objects', items: ['חליל', 'כינור', 'תוף', 'גיטרה', 'פסנתר', 'חצוצרה', 'צ׳לו', 'נבל'] },
  { label: 'כלי תחבורה', group: 'objects', items: ['אוטובוס', 'רכבת', 'מטוס', 'אופניים', 'ספינה', 'משאית', 'מונית', 'אופנוע'] },
  { label: 'רהיטים', group: 'home', items: ['שולחן', 'כיסא', 'ארון', 'ספה', 'מיטה', 'מדף', 'שידה'] },
  { label: 'פריטי לבוש', group: 'home', items: ['חולצה', 'מכנסיים', 'חצאית', 'מעיל', 'גרביים', 'כובע', 'צעיף', 'שמלה'] },
  { label: 'כלי מטבח', group: 'kitchen', items: ['סיר', 'מחבת', 'כף', 'מזלג', 'סכין', 'צלחת', 'כוס', 'מצקת'] },
  { label: 'חלקי גוף', group: 'body', items: ['יד', 'רגל', 'ראש', 'אף', 'אוזן', 'עין', 'כתף', 'ברך'] },
  { label: 'צבעים', group: 'colors', items: ['אדום', 'כחול', 'ירוק', 'צהוב', 'כתום', 'סגול', 'ורוד', 'חום'] },
]

export type SubGroup = { label: string; items: string[] }

// Two subgroups of the same parent: three words from one subgroup and one from the other.
export const subGroupSets: SubGroup[][] = [
  [
    { label: 'כלי נשיפה', items: ['חליל', 'חצוצרה', 'חלילית', 'קלרנית', 'סקסופון', 'טרומבון'] },
    { label: 'כלי מיתר', items: ['כינור', 'גיטרה', 'צ׳לו', 'נבל', 'קונטרבס', 'מנדולינה'] },
  ],
  [
    { label: 'אוכלי עשב', items: ['פרה', 'סוס', 'כבשה', 'ארנב', 'פיל', 'ג׳ירפה', 'עז'] },
    { label: 'טורפים', items: ['אריה', 'נמר', 'זאב', 'צ׳יטה'] },
  ],
  [
    { label: 'כלי תחבורה ביבשה', items: ['אוטובוס', 'רכבת', 'משאית', 'מונית', 'אופנוע', 'אופניים'] },
    { label: 'כלי תחבורה בים', items: ['ספינה', 'סירה', 'צוללת', 'מעבורת'] },
  ],
  [
    { label: 'פירות הדר', items: ['תפוז', 'אשכולית', 'לימון', 'קלמנטינה', 'פומלה'] },
    { label: 'פירות שאינם הדר', items: ['תפוח', 'אגס', 'ענבים', 'שזיף', 'בננה', 'אפרסק'] },
  ],
]

export type Relation = {
  id: string
  difficulty: Difficulty
  pairs: Array<[string, string]>
  // Explains the shared relation, followed by an example from each pair.
  rule: string
}

export const relations: Relation[] = [
  {
    id: 'opposites',
    difficulty: 1,
    rule: 'בכל זוג המילים הפוכות במשמעותן',
    pairs: [
      ['חם', 'קר'], ['גבוה', 'נמוך'], ['מלא', 'ריק'], ['יום', 'לילה'], ['פתוח', 'סגור'], ['מהיר', 'איטי'],
      ['עשיר', 'עני'], ['קל', 'כבד'], ['חזק', 'חלש'], ['רחב', 'צר'], ['אור', 'חושך'], ['שמח', 'עצוב'],
    ],
  },
  {
    id: 'offspring',
    difficulty: 1,
    rule: 'בכל זוג המילה הראשונה היא הצאצא הצעיר של בעל החיים השני',
    pairs: [['עגל', 'פרה'], ['טלה', 'כבשה'], ['סייח', 'סוס'], ['גדי', 'עז'], ['אפרוח', 'תרנגולת'], ['חתלתול', 'חתול']],
  },
  {
    id: 'part',
    difficulty: 1,
    rule: 'בכל זוג המילה הראשונה היא חלק מהמילה השנייה',
    pairs: [
      ['גלגל', 'מכונית'], ['אצבע', 'כף יד'], ['כנף', 'מטוס'], ['מקש', 'מקלדת'], ['עלה', 'עץ'], ['מדף', 'ארון'],
      ['אות', 'מילה'], ['מחוג', 'שעון'],
    ],
  },
  {
    id: 'group',
    difficulty: 1,
    rule: 'בכל זוג המילה הראשונה היא פרט אחד מתוך הקבוצה שהמילה השנייה מציינת',
    pairs: [
      ['כבשה', 'עדר'], ['שחקן', 'קבוצה'], ['חייל', 'צבא'], ['תלמיד', 'כיתה'], ['זמר', 'מקהלה'], ['ציפור', 'להקה'],
      ['דבורה', 'נחיל'],
    ],
  },
  {
    id: 'tool',
    difficulty: 2,
    rule: 'בכל זוג המילה הראשונה היא כלי, והשנייה היא הפעולה שעושים בעזרתו',
    pairs: [
      ['סכין', 'לחתוך'], ['מכחול', 'לצייר'], ['מחק', 'למחוק'], ['מספריים', 'לגזור'], ['מטאטא', 'לטאטא'],
      ['מקדחה', 'לקדוח'], ['מחט', 'לתפור'], ['מצלמה', 'לצלם'],
    ],
  },
  {
    id: 'profession',
    difficulty: 2,
    rule: 'בכל זוג המילה הראשונה היא מקצוע, והשנייה היא המקום שבו עובדים',
    pairs: [
      ['רופא', 'בית חולים'], ['מורה', 'בית ספר'], ['אופה', 'מאפייה'], ['ספרן', 'ספרייה'], ['מלצר', 'מסעדה'],
      ['נגר', 'נגרייה'], ['חקלאי', 'שדה'], ['שוטר', 'תחנת משטרה'],
    ],
  },
  {
    id: 'intensity',
    difficulty: 2,
    rule: 'בכל זוג המילה השנייה היא דרגה חזקה יותר של המילה הראשונה',
    pairs: [['חם', 'רותח'], ['קר', 'קפוא'], ['גדול', 'ענק'], ['קטן', 'זעיר'], ['עייף', 'תשוש'], ['יפה', 'מרהיב']],
  },
  {
    id: 'material',
    difficulty: 3,
    rule: 'בכל זוג המילה הראשונה היא חומר הגלם שממנו מכינים את המילה השנייה',
    pairs: [['חלב', 'גבינה'], ['עץ', 'נייר'], ['חול', 'זכוכית'], ['ענבים', 'יין'], ['קמח', 'לחם'], ['צמר', 'סוודר']],
  },
  {
    id: 'cause',
    difficulty: 3,
    rule: 'בכל זוג המילה הראשונה גורמת לשנייה או מביאה אותה',
    pairs: [['אש', 'עשן'], ['גשם', 'שלולית'], ['מכה', 'חבורה'], ['קור', 'צמרמורת'], ['מאמץ', 'עייפות']],
  },
]

// Relations that can be confused with each other must not appear in the same question.
export const confusableRelations: Array<[string, string]> = [
  ['part', 'group'],
  ['intensity', 'opposites'],
  ['material', 'part'],
]

export type Antonym = { word: string; answer: string; wrong: [string, string, string]; difficulty: Difficulty }

export const antonyms: Antonym[] = [
  { word: 'נדיב', answer: 'קמצן', wrong: ['עשיר', 'שמח', 'חכם'], difficulty: 1 },
  { word: 'אמיץ', answer: 'פחדן', wrong: ['חזק', 'זריז', 'חכם'], difficulty: 1 },
  { word: 'שופע', answer: 'דל', wrong: ['רב', 'גדול', 'יפה'], difficulty: 2 },
  { word: 'עמוק', answer: 'רדוד', wrong: ['רחב', 'כהה', 'ארוך'], difficulty: 1 },
  { word: 'רופף', answer: 'הדוק', wrong: ['רחב', 'שקט', 'קל'], difficulty: 2 },
  { word: 'מוצק', answer: 'נוזלי', wrong: ['כבד', 'קשה', 'כהה'], difficulty: 2 },
  { word: 'מתחיל', answer: 'מסיים', wrong: ['מתכנן', 'בונה', 'מנסה'], difficulty: 1 },
  { word: 'מרוצה', answer: 'מאוכזב', wrong: ['שמח', 'רגוע', 'עייף'], difficulty: 2 },
  { word: 'שגרתי', answer: 'חריג', wrong: ['רגיל', 'קבוע', 'חוזר'], difficulty: 2 },
  { word: 'פשוט', answer: 'מורכב', wrong: ['קל', 'ברור', 'קצר'], difficulty: 2 },
  { word: 'מסכים', answer: 'מתנגד', wrong: ['מאשר', 'שואל', 'מקשיב'], difficulty: 2 },
  { word: 'להתקרב', answer: 'להתרחק', wrong: ['לעצור', 'להגיע', 'לחכות'], difficulty: 1 },
  { word: 'לאסוף', answer: 'לפזר', wrong: ['לשמור', 'לחפש', 'לספור'], difficulty: 2 },
  { word: 'לבנות', answer: 'להרוס', wrong: ['לתקן', 'לצבוע', 'לתכנן'], difficulty: 1 },
  { word: 'להעלות', answer: 'להוריד', wrong: ['להרים', 'להחזיק', 'לשמור'], difficulty: 1 },
  { word: 'חיצוני', answer: 'פנימי', wrong: ['עליון', 'קדמי', 'רחוק'], difficulty: 2 },
  { word: 'זמני', answer: 'קבוע', wrong: ['קצר', 'מהיר', 'חולף'], difficulty: 2 },
  { word: 'שקט', answer: 'רועש', wrong: ['חרישי', 'נעים', 'איטי'], difficulty: 1 },
  { word: 'נדיר', answer: 'שכיח', wrong: ['יקר', 'קטן', 'מיוחד'], difficulty: 2 },
  { word: 'מאוחר', answer: 'מוקדם', wrong: ['חדש', 'ארוך', 'איטי'], difficulty: 1 },
]

export type Meaning = { word: string; answer: string; wrong: [string, string, string]; difficulty: Difficulty }

export const meanings: Meaning[] = [
  { word: 'נועז', answer: 'אמיץ ומוכן לקחת סיכון', wrong: ['זהיר מאוד', 'עצלן ונינוח', 'שקט ועדין'], difficulty: 2 },
  { word: 'שאפתן', answer: 'ששואף להישגים גדולים', wrong: ['שמוותר מהר', 'שאוהב לישון הרבה', 'שחוסך בכסף'], difficulty: 2 },
  { word: 'מהסס', answer: 'מתקשה להחליט', wrong: ['מחליט במהירות', 'כועס מאוד', 'צוחק הרבה'], difficulty: 3 },
  { word: 'קפדן', answer: 'מקפיד על כל הפרטים', wrong: ['מזלזל בפרטים', 'מדבר הרבה', 'אוהב לטייל'], difficulty: 3 },
  { word: 'ממושך', answer: 'נמשך זמן רב', wrong: ['נגמר מהר', 'חזק מאוד', 'רועש מאוד'], difficulty: 2 },
  { word: 'מרתק', answer: 'מעניין מאוד', wrong: ['משעמם מאוד', 'מפחיד מאוד', 'ארוך מאוד'], difficulty: 2 },
  { word: 'חרוץ', answer: 'עובד קשה ובשקדנות', wrong: ['נח הרבה', 'מדבר הרבה', 'אוהב לשחק'], difficulty: 2 },
  { word: 'מתמיד', answer: 'ממשיך ואינו מוותר', wrong: ['מוותר בקלות', 'מתעצבן מהר', 'שוכח מהר'], difficulty: 3 },
  { word: 'נדיר', answer: 'קיים רק במעט ואינו שכיח', wrong: ['נמצא בכל מקום', 'גדול מאוד', 'ישן מאוד'], difficulty: 3 },
  { word: 'אדיב', answer: 'מתנהג בנימוס וביחס טוב', wrong: ['כועס ומרים קול', 'מתעלם מאחרים', 'מדבר בקול רם מאוד'], difficulty: 2 },
]

export type OrderAttribute = {
  high: [string, string]
  low: [string, string]
  top: string
  bottom: string
  order: string
}

export const orderAttributes: OrderAttribute[] = [
  { high: ['גבוה', 'גבוהה'], low: ['נמוך', 'נמוכה'], top: 'הגבוה ביותר', bottom: 'הנמוך ביותר', order: 'מהגבוה ביותר אל הנמוך ביותר' },
  { high: ['מבוגר', 'מבוגרת'], low: ['צעיר', 'צעירה'], top: 'המבוגר ביותר', bottom: 'הצעיר ביותר', order: 'מהמבוגר ביותר אל הצעיר ביותר' },
  { high: ['מהיר', 'מהירה'], low: ['איטי', 'איטית'], top: 'המהיר ביותר', bottom: 'האיטי ביותר', order: 'מהמהיר ביותר אל האיטי ביותר' },
  { high: ['כבד', 'כבדה'], low: ['קל', 'קלה'], top: 'הכבד ביותר', bottom: 'הקל ביותר', order: 'מהכבד ביותר אל הקל ביותר' },
]
