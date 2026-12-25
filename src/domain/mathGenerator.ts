import {
  byGender,
  generateFromFamilies,
  ltr,
  people,
  pick,
  randInt,
  type Draft,
  type FamilySpec,
  type Rng,
} from './generatorUtils'
import type { Question } from './types'

const maqaf = '־'

const nextNumber = (terms: number[]): string => `מה המספר הבא?\n${ltr(`${terms.join(', ')}, ?`)}`

const seqGrow = (rng: Rng): Draft => {
  const start = randInt(rng, 1, 12)
  const firstGap = randInt(rng, 1, 4)
  const growth = randInt(rng, 1, 3)
  const gaps = Array.from({ length: 5 }, (_, index) => firstGap + growth * index)
  const terms = [start]

  gaps.forEach((gap) => terms.push(terms[terms.length - 1] + gap))

  const shown = terms.slice(0, 5)
  const answer = terms[5]
  const last = shown[4]

  return {
    skill: 'סדרות',
    difficulty: 2,
    prompt: nextNumber(shown),
    correct: answer,
    wrong: [last + gaps[3], last + gaps[4] + growth, answer + 1, answer - 1, last + gaps[4] - growth],
    explanation: `ההפרשים בין האיברים הם ${gaps.slice(0, 4).join(', ')}, וכל הפרש גדול מהקודם ב־${growth}. ההפרש הבא הוא ${gaps[4]}, ולכן ${last} + ${gaps[4]} = ${answer}.`,
  }
}

const seqGeo = (rng: Rng): Draft => {
  const ratio = pick(rng, [2, 3])
  const start = randInt(rng, 1, ratio === 2 ? 9 : 4)
  const terms = Array.from({ length: 5 }, (_, index) => start * ratio ** index)
  const answer = terms[4]
  const last = terms[3]

  return {
    skill: 'סדרות',
    difficulty: 1,
    prompt: nextNumber(terms.slice(0, 4)),
    correct: answer,
    wrong: [last + (last - terms[2]), answer + ratio, answer - ratio, answer + 10, answer - 10],
    explanation: `כל איבר גדול פי ${ratio} מהקודם, ולכן ${last} × ${ratio} = ${answer}.`,
  }
}

const seqAlt = (rng: Rng): Draft => {
  const a = randInt(rng, 1, 20)
  const b = randInt(rng, 30, 60)
  const stepA = randInt(rng, 2, 5)
  const stepB = pick(rng, [-6, -5, -4, -3, 3, 4, 5, 6, 7])
  const terms = [a, b, a + stepA, b + stepB, a + 2 * stepA, b + 2 * stepB, a + 3 * stepA, b + 3 * stepB]
  const answer = terms[7]

  return {
    skill: 'סדרות',
    difficulty: 3,
    prompt: nextNumber(terms.slice(0, 7)),
    correct: answer,
    wrong: [terms[6] + stepA, terms[6] + stepB, answer + 1, answer - 1, answer + stepA],
    explanation: `הסדרה בנויה משתי סדרות שמשתלבות: במקומות האי־זוגיים מוסיפים ${stepA} בכל פעם (${terms[0]}, ${terms[2]}, ${terms[4]}, ${terms[6]}), ובמקומות הזוגיים ${stepB > 0 ? 'מוסיפים' : 'מחסירים'} ${Math.abs(stepB)} (${terms[1]}, ${terms[3]}, ${terms[5]}). לכן האיבר הבא הוא ${terms[5]} ${stepB > 0 ? '+' : '-'} ${Math.abs(stepB)} = ${answer}.`,
  }
}

const fractions: Array<{ num: number; den: number; name: string }> = [
  { num: 2, den: 3, name: 'שני שלישים' },
  { num: 3, den: 4, name: 'שלושה רבעים' },
  { num: 2, den: 5, name: 'שתי חמישיות' },
  { num: 3, den: 5, name: 'שלוש חמישיות' },
  { num: 3, den: 10, name: 'שלוש עשיריות' },
  { num: 5, den: 6, name: 'חמש שישיות' },
  { num: 3, den: 8, name: 'שלוש שמיניות' },
]

const fractionOf = (rng: Rng): Draft => {
  const fraction = pick(rng, fractions)
  const unit = randInt(rng, 3, 16)
  const total = fraction.den * unit
  const answer = fraction.num * unit

  return {
    skill: 'שברים',
    difficulty: 1,
    prompt: `כמה זה ${fraction.name} מ${maqaf}${total}?`,
    correct: answer,
    wrong: [unit, total - answer, answer + fraction.num, answer + unit, answer - 1, answer + 1],
    explanation: `קודם מחלקים: ${ltr(`${total} ÷ ${fraction.den} = ${unit}`)}, ואז מכפילים ב־${fraction.num}: ${ltr(`${unit} × ${fraction.num} = ${answer}`)}.`,
  }
}

const percentOf = (rng: Rng): Draft => {
  const percent = pick(rng, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75])
  const total = 20 * randInt(rng, 2, 15)
  const answer = (total * percent) / 100

  return {
    skill: 'אחוזים',
    difficulty: 1,
    prompt: `כמה הם ${percent}% מ${maqaf}${total}?`,
    correct: answer,
    wrong: [total - answer, answer + percent, answer * 2, answer + 5, answer - 2, percent],
    explanation: `${percent}% מ־${total} הם ${total} × ${percent} ÷ 100 = ${answer}.`,
  }
}

const percentChange = (rng: Rng): Draft => {
  if (rng() < 0.55) {
    const price = pick(rng, [40, 60, 80, 100, 120, 160, 200, 240])
    const percent = pick(rng, [10, 20, 25, 30, 40, 50])
    const change = (price * percent) / 100
    const increase = rng() < 0.5
    const newPrice = increase ? price + change : price - change

    return {
      skill: 'אחוזים',
      difficulty: 3,
      prompt: `המחיר ${increase ? 'עלה' : 'ירד'} מ${maqaf}${price} ל${maqaf}${newPrice} שקלים.\nבכמה אחוזים?`,
      correct: `${percent}%`,
      wrong: [`${percent + 5}%`, `${percent - 5}%`, `${percent + 10}%`, `${change}%`, `${percent * 2}%`],
      explanation: `השינוי הוא ${change} שקלים. ${change} מתוך ${price} הם ${percent}%, כי ${price} × ${percent} ÷ 100 = ${change}.`,
    }
  }

  const price = pick(rng, [40, 60, 80, 120, 150, 200, 240, 300])
  const percent = pick(rng, [10, 20, 25, 30, 40, 50])
  const discount = (price * percent) / 100
  const final = price - discount

  return {
    skill: 'אחוזים',
    difficulty: 2,
    prompt: `חולצה עולה ${price} שקלים.\nיש הנחה של ${percent}%.\nכמה משלמים?`,
    correct: final,
    wrong: [discount, price + discount, final + 10, final - 10, price - percent],
    explanation: `ההנחה היא ${percent}% מ־${price}, כלומר ${discount} שקלים. ${price} פחות ${discount} שווה ${final}.`,
  }
}

const age = (rng: Rng): Draft => {
  const person = pick(rng, people.filter((item) => item.female))
  const now = randInt(rng, 8, 14)
  const gap = randInt(rng, 20, 35)
  const years = randInt(rng, 3, 8)
  const answer = now + gap + years

  return {
    skill: 'גיל ומספרים',
    difficulty: 1,
    prompt: `${person.name} בת ${now}.\nאמא שלה גדולה ממנה ב${maqaf}${gap} שנים.\nבת כמה תהיה האמא בעוד ${years} שנים?`,
    correct: answer,
    wrong: [now + gap, now + years, gap + years, answer + 1, answer - years],
    explanation: `היום האם בת ${now} + ${gap} = ${now + gap}. בעוד ${years} שנים היא תהיה בת ${now + gap} + ${years} = ${answer}.`,
  }
}

const ageRatio = (rng: Rng): Draft => {
  const son = randInt(rng, 5, 15)
  const times = pick(rng, [3, 4, 5])
  const gap = son * (times - 1)

  return {
    skill: 'גיל ומספרים',
    difficulty: 3,
    prompt: `אבא גדול פי ${times} מהבן שלו.\nההפרש ביניהם ${gap} שנים.\nבן כמה הבן?`,
    correct: son,
    wrong: [son * times, son + 4, son - 2, gap - son, gap / 2],
    explanation: `אם גיל הבן הוא חלק אחד, גיל האב הוא ${times} חלקים, וההפרש הוא ${times - 1} חלקים. ${gap} ÷ ${times - 1} = ${son}.`,
  }
}

const ratioThemes: Array<[string, string]> = [
  ['בנים', 'בנות'],
  ['תפוחים', 'אגסים'],
  ['ספרים', 'מחברות'],
  ['חולצות', 'מכנסיים'],
]

const ratio = (rng: Rng): Draft | null => {
  const [first, second] = pick(rng, ratioThemes)
  const a = randInt(rng, 2, 5)
  const b = randInt(rng, 2, 7)

  if (a === b) {
    return null
  }

  const times = randInt(rng, 2, 9)

  return {
    skill: 'יחסים',
    difficulty: 1,
    prompt: `על כל ${a} ${first} יש ${b} ${second}.\nיש ${a * times} ${first}.\nכמה ${second} יש?`,
    correct: b * times,
    wrong: [a * times + b, b * times + times, b * times - times, a * times, b + times],
    explanation: `${a * times} ÷ ${a} = ${times}, כלומר היחס חוזר ${times} פעמים. ${b} × ${times} = ${b * times}.`,
  }
}

const split = (rng: Rng): Draft => {
  const [a, b] = pick(rng, [
    [2, 3],
    [3, 5],
    [2, 5],
    [3, 4],
    [4, 5],
    [5, 7],
  ] as const)
  const times = randInt(rng, 3, 12)
  const total = (a + b) * times

  return {
    skill: 'יחסים',
    difficulty: 3,
    prompt: `דנה ורון מחלקים ${total} שקלים.\nעל כל ${a} שקלים לדנה, רון מקבל ${b}.\nכמה מקבל רון?`,
    correct: b * times,
    wrong: [a * times, total / 2, b * times + times, b * times - times, total - b],
    explanation: `כל סבב של חלוקה הוא ${a} + ${b} = ${a + b} שקלים, ולכן יש ${total} ÷ ${a + b} = ${times} סבבים. רון מקבל ${b} × ${times} = ${b * times}.`,
  }
}

const average = (rng: Rng): Draft | null => {
  const count = pick(rng, [3, 4])

  for (let attempt = 0; attempt < 50; attempt += 1) {
    const numbers = Array.from({ length: count }, () => randInt(rng, 8, 45))
    const sum = numbers.reduce((total, value) => total + value, 0)

    if (sum % count === 0 && new Set(numbers).size === count) {
      const mean = sum / count

      return {
        skill: 'חקר מידע',
        difficulty: 1,
        prompt: `מה הממוצע?\n${numbers.join(', ')}`,
        correct: mean,
        wrong: [mean + 1, mean - 1, mean + 2, mean - 2, Math.max(...numbers)],
        explanation: `הסכום הוא ${sum}, ומחלקים ב־${count}: ${sum} ÷ ${count} = ${mean}.`,
      }
    }
  }

  return null
}

const averageMissing = (rng: Rng): Draft | null => {
  if (rng() < 0.5) {
    const mean = randInt(rng, 10, 40)
    const x = randInt(rng, 5, 45)
    const y = randInt(rng, 5, 45)
    const answer = 3 * mean - x - y

    if (answer < 3 || answer === x || answer === y) {
      return null
    }

    return {
      skill: 'חקר מידע',
      difficulty: 3,
      prompt: `הממוצע של 3 מספרים הוא ${mean}.\nשניים מהם: ${x} ו${maqaf}${y}.\nמה השלישי?`,
      correct: answer,
      wrong: [mean, 3 * mean - x, answer + 3, answer - 3, 3 * mean],
      explanation: `סכום שלושת המספרים הוא ${mean} × 3 = ${3 * mean}. ${3 * mean} פחות ${x} פחות ${y} שווה ${answer}.`,
    }
  }

  const first = randInt(rng, 68, 88)
  const target = first + randInt(rng, 2, 5)
  const answer = 4 * target - 3 * first

  if (answer > 100) {
    return null
  }

  const person = pick(rng, people)

  return {
    skill: 'חקר מידע',
    difficulty: 3,
    prompt: `${person.name} ${byGender(person, 'קיבל', 'קיבלה')} ממוצע ${first} ב־3 מבחנים.\nאיזה ציון ${byGender(person, 'צריך', 'צריכה')} ברביעי,\nכדי שהממוצע יהיה ${target}?`,
    correct: answer,
    wrong: [target, 2 * target - first, answer - 4, answer - 8, target + 5],
    explanation: `בארבעה מבחנים הסכום צריך להיות ${target} × 4 = ${4 * target}. בשלושת המבחנים הראשונים הסכום הוא ${first} × 3 = ${3 * first}. לכן הציון הרביעי הוא ${4 * target} - ${3 * first} = ${answer}.`,
  }
}

const speed = (rng: Rng): Draft => {
  const v = pick(rng, [40, 45, 50, 60, 70, 80, 90])
  const hours = randInt(rng, 2, 6)

  if (rng() < 0.5) {
    return {
      skill: 'תנועה',
      difficulty: 1,
      prompt: `מכונית נוסעת ${v} קמ״ש.\nכמה קילומטרים תעבור ב${maqaf}${hours} שעות?`,
      correct: v * hours,
      wrong: [v + hours, v * (hours + 1), v * (hours - 1), v * hours + 10, v * hours - 10],
      explanation: `מרחק הוא מהירות כפול זמן: ${v} × ${hours} = ${v * hours} ק״מ.`,
    }
  }

  return {
    skill: 'תנועה',
    difficulty: 1,
    prompt: `מכונית נוסעת ${v} קמ״ש.\nבכמה שעות תעבור ${v * hours} ק״מ?`,
    correct: hours,
    wrong: [hours + 1, hours - 1, hours + 2, v, hours * 2],
    explanation: `זמן הוא מרחק חלקי מהירות: ${v * hours} ÷ ${v} = ${hours} שעות.`,
  }
}

const speedTwoLegs = (rng: Rng): Draft | null => {
  const t1 = randInt(rng, 1, 3)
  const t2 = randInt(rng, 1, 3)
  const v1 = randInt(rng, 8, 30)
  const v2 = randInt(rng, 8, 30)

  if (v1 === v2) {
    return null
  }

  const total = t1 * v1 + t2 * v2
  const hoursText = (value: number) => (value === 1 ? 'שעה אחת' : value === 2 ? 'שעתיים' : 'שלוש שעות')

  return {
    skill: 'תנועה',
    difficulty: 3,
    prompt: `רוכב נסע ${hoursText(t1)} ב${maqaf}${v1} קמ״ש,\nואז ${hoursText(t2)} ב${maqaf}${v2} קמ״ש.\nכמה קילומטרים נסע?`,
    correct: total,
    wrong: [(v1 + v2) * (t1 + t2), (v1 + v2) * 2, total + v1, total - v2, (t1 + t2) * Math.max(v1, v2)],
    explanation: `בקטע הראשון עבר ${t1} × ${v1} = ${t1 * v1} ק״מ, ובקטע השני ${t2} × ${v2} = ${t2 * v2} ק״מ. ביחד: ${total} ק״מ.`,
  }
}

const rectangle = (rng: Rng): Draft | null => {
  const length = randInt(rng, 6, 20)
  const width = randInt(rng, 3, length - 1)

  if (rng() < 0.6) {
    const perimeter = 2 * (length + width)

    return {
      skill: 'גיאומטריה',
      difficulty: 2,
      prompt: `היקף המלבן ${perimeter} ס״מ.\nהאורך שלו ${length} ס״מ.\nמה השטח בסמ״ר?`,
      correct: length * width,
      wrong: [length + width, length * width + length, length * width - width, 2 * length * width, perimeter * length / 2],
      explanation: `חצי מההיקף הוא ${perimeter / 2}, ולכן הרוחב הוא ${perimeter / 2} - ${length} = ${width}. השטח הוא ${length} × ${width} = ${length * width}.`,
    }
  }

  const area = length * width

  return {
    skill: 'גיאומטריה',
    difficulty: 3,
    prompt: `שטח המלבן ${area} סמ״ר.\nצלע אחת ${length} ס״מ.\nמה ההיקף בס״מ?`,
    correct: 2 * (length + width),
    wrong: [length + width, 4 * length, area + length, 2 * area / length + length, 2 * (length + width) + 4],
    explanation: `הצלע השנייה היא ${area} ÷ ${length} = ${width}. ההיקף הוא 2 × (${length} + ${width}) = ${2 * (length + width)}.`,
  }
}

const square = (rng: Rng): Draft => {
  const side = randInt(rng, 3, 16)

  return {
    skill: 'גיאומטריה',
    difficulty: 2,
    prompt: `שטח הריבוע ${side * side} סמ״ר.\nמה ההיקף בס״מ?`,
    correct: 4 * side,
    wrong: [2 * side, side * side, 4 * side + 4, 4 * side - 4, side],
    explanation: `${side} × ${side} = ${side * side}, ולכן אורך הצלע הוא ${side}. ההיקף הוא 4 × ${side} = ${4 * side}.`,
  }
}

const shopping = (rng: Rng): Draft => {
  const [item1, items1, item2, items2] = pick(rng, [
    ['ספר', 'ספרים', 'מחברת', 'מחברות'],
    ['עט', 'עטים', 'מחק', 'מחקים'],
  ] as const)
  const p = randInt(rng, 5, 15)
  const q = randInt(rng, 3, 9)
  const k = randInt(rng, 2, 4)
  const m = randInt(rng, 2, 4)
  const total = k * p + m * q
  const intro = `${item1}: ${p} שקלים. ${item2}: ${q} שקלים.\nקונים ${k} ${items1} ו${maqaf}${m} ${items2}.\n`

  if (rng() < 0.5) {
    return {
      skill: 'בעיות',
      difficulty: 1,
      prompt: `${intro}כמה משלמים?`,
      correct: total,
      wrong: [(k + m) * p, (k + m) * q, total + p, total - q, p + q],
      explanation: `${k} × ${p} = ${k * p}, ${m} × ${q} = ${m * q}. ביחד ${total} שקלים.`,
    }
  }

  return {
    skill: 'בעיות',
    difficulty: 1,
    prompt: `${intro}משלמים 100 שקלים.\nכמה עודף?`,
    correct: 100 - total,
    wrong: [total, 100 - total + p, 100 - total - q, 100 - (k + m) * p, 100 - total + 10],
    explanation: `המחיר הכולל הוא ${k} × ${p} + ${m} × ${q} = ${total} שקלים. העודף הוא 100 - ${total} = ${100 - total}.`,
  }
}

const leftover = (rng: Rng): Draft => {
  const person = pick(rng, people)
  const he = byGender(person, 'הוא', 'היא')
  const bags = randInt(rng, 3, 8)
  const each = randInt(rng, 6, 15)
  const ate = randInt(rng, 5, bags * each - 5)

  return {
    skill: 'בעיות',
    difficulty: 1,
    prompt: `${person.name} ${byGender(person, 'קנה', 'קנתה')} ${bags} שקיות.\nבכל שקית ${each} סוכריות.\n${he} ${byGender(person, 'אכל', 'אכלה')} ${ate}.\nכמה נשארו?`,
    correct: bags * each - ate,
    wrong: [bags * each + ate, bags * each, bags * each - ate + bags, bags * each - ate - bags, bags + each - ate],
    explanation: `בסך הכול יש ${bags} × ${each} = ${bags * each} סוכריות. ${bags * each} - ${ate} = ${bags * each - ate}.`,
  }
}

const numberPuzzle = (rng: Rng): Draft | null => {
  if (rng() < 0.6) {
    const x = randInt(rng, 3, 20)
    const times = randInt(rng, 2, 7)
    const plus = randInt(rng, 3, 15)
    const result = times * x + plus

    return {
      skill: 'בעיות',
      difficulty: 3,
      prompt: `כפלתי מספר ב${maqaf}${times},\nהוספתי ${plus}, ויצא ${result}.\nמה המספר?`,
      correct: x,
      wrong: [result - plus, x + 1, x - 1, x + 2, times + plus],
      explanation: `מחזירים לאחור: ${result} - ${plus} = ${result - plus}, ואז ${result - plus} ÷ ${times} = ${x}.`,
    }
  }

  const n = randInt(rng, 8, 60)
  const sum = 2 * n + 1

  return {
    skill: 'בעיות',
    difficulty: 3,
    prompt: `שני מספרים עוקבים, ביחד ${sum}.\nמה הקטן?`,
    correct: n,
    wrong: [n + 1, n - 1, n + 2, sum - 1, sum / 2 + 1],
    explanation: `שני מספרים עוקבים הם n ו־n + 1, וסכומם 2n + 1 = ${sum}. לכן n = ${n}.`,
  }
}

const work = (rng: Rng): Draft | null => {
  const workers = pick(rng, [3, 4, 6, 8, 9, 12])
  const days = pick(rng, [6, 8, 10, 12, 18, 24])
  const total = workers * days
  const others = [2, 3, 4, 6, 8, 9, 12, 18, 24].filter((value) => value !== workers && total % value === 0)

  if (others.length === 0) {
    return null
  }

  const next = pick(rng, others)
  const answer = total / next

  return {
    skill: 'הספק',
    difficulty: 3,
    prompt: `${workers} פועלים בונים קיר ב${maqaf}${days} ימים.\nבכמה ימים יבנו אותו ${next} פועלים?\n(באותו קצב)`,
    correct: answer,
    wrong: [days, days + (next - workers), days + Math.abs(next - workers), (days * next) / workers, answer + 2, answer - 2],
    explanation: `העבודה כולה שווה ${workers} × ${days} = ${total} ימי עבודה של פועל אחד. ${total} ÷ ${next} = ${answer} ימים.`,
  }
}

const counting = (rng: Rng): Draft | null => {
  const limit = pick(rng, [50, 60, 80, 100, 120, 150])
  const divisor = pick(rng, [6, 7, 8, 9, 12, 13, 15])
  let answer = 0

  for (let value = 1; value <= limit; value += 1) {
    if (value % divisor === 0) {
      answer += 1
    }
  }

  return {
    skill: 'בעיות',
    difficulty: 3,
    prompt: `כמה מספרים מ־1 עד ${limit}\nמתחלקים ב${maqaf}${divisor} בלי שארית?`,
    correct: answer,
    wrong: [answer + 1, answer - 1, answer + 2, answer - 2],
    explanation: `המספרים הם ${divisor}, ${divisor * 2}, ${divisor * 3} וכן הלאה עד ${answer * divisor}. יש ${answer} כאלה.`,
  }
}

const families: FamilySpec[] = [
  { build: seqGrow, count: 5 },
  { build: seqGeo, count: 5 },
  { build: seqAlt, count: 4 },
  { build: fractionOf, count: 6 },
  { build: percentOf, count: 5 },
  { build: percentChange, count: 4 },
  { build: age, count: 4 },
  { build: ageRatio, count: 3 },
  { build: ratio, count: 5 },
  { build: split, count: 4 },
  { build: average, count: 4 },
  { build: averageMissing, count: 4 },
  { build: speed, count: 3 },
  { build: speedTwoLegs, count: 3 },
  { build: rectangle, count: 4 },
  { build: square, count: 3 },
  { build: shopping, count: 3 },
  { build: leftover, count: 3 },
  { build: numberPuzzle, count: 3 },
  { build: work, count: 2 },
  { build: counting, count: 2 },
]

export function generateMathQuestions(takenPrompts: ReadonlySet<string>): Question[] {
  return generateFromFamilies(families, 'math', 'm2-', 1, takenPrompts, 20240601)
}
