import {
  byGender,
  generateFromFamilies,
  people,
  pick,
  randInt,
  type Draft,
  type FamilySpec,
  type Rng,
} from './generatorUtils'
import type { Question } from './types'

const maqaf = '־'

const mulDiv = (rng: Rng): Draft => {
  const a = randInt(rng, 6, 15)
  const b = randInt(rng, 3, 12)
  const product = a * b

  if (rng() < 0.6) {
    return {
      skill: 'חשבונות',
      difficulty: 1,
      prompt: `כמה הם ${a} × ${b}?`,
      correct: product,
      wrong: [product + a, product - b, product + b, product + 10, product - 10, product - a],
      explanation: `${a} כפול ${b} שווה ${product}.`,
    }
  }

  return {
    skill: 'חשבונות',
    difficulty: 1,
    prompt: `כמה הם ${product} ÷ ${b}?`,
    correct: a,
    wrong: [a + 1, a - 1, a + 2, a - 2, b, a + 10],
    explanation: `${product} מחולק ב־${b} שווה ${a}, כי ${a} × ${b} = ${product}.`,
  }
}

const missing = (rng: Rng): Draft => {
  const a = randInt(rng, 18, 79)
  const c = randInt(rng, 14, 58)
  const sum = a + c

  if (rng() < 0.5) {
    return {
      skill: 'חיבור וחיסור',
      difficulty: 1,
      prompt: `איזה מספר משלים: ${a} + __ = ${sum}?`,
      correct: c,
      wrong: [c + 10, c - 10, c + 1, c - 1, c + 2],
      explanation: `${sum} פחות ${a} שווה ${c}.`,
    }
  }

  return {
    skill: 'חיבור וחיסור',
    difficulty: 1,
    prompt: `איזה מספר משלים: ${sum} - __ = ${a}?`,
    correct: c,
    wrong: [c + 10, c - 10, c + 1, c - 1, sum],
    explanation: `${sum} פחות ${a} שווה ${c}, ולכן ${sum} - ${c} = ${a}.`,
  }
}

const seqArith = (rng: Rng): Draft => {
  const up = rng() < 0.6
  const step = randInt(rng, 2, 9)
  const start = up ? randInt(rng, 1, 40) : randInt(rng, 60, 100)
  const terms = Array.from({ length: 6 }, (_, index) => start + (up ? 1 : -1) * step * index)
  const answer = terms[5]

  return {
    skill: 'סדרות',
    difficulty: 1,
    prompt: `השלימו את הסדרה: ${terms.slice(0, 5).join(', ')}, __`,
    correct: answer,
    wrong: [answer + 1, answer - 1, answer + (up ? step : -step), answer + (up ? -step : step), answer + 2],
    explanation: `כל איבר ${up ? 'גדול' : 'קטן'} מהקודם ב־${step}, ולכן האיבר הבא הוא ${answer}.`,
  }
}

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
    prompt: `השלימו את הסדרה: ${shown.join(', ')}, __`,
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
    difficulty: 2,
    prompt: `השלימו את הסדרה: ${terms.slice(0, 4).join(', ')}, __`,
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
    prompt: `השלימו את הסדרה: ${terms.slice(0, 7).join(', ')}, __`,
    correct: answer,
    wrong: [terms[6] + stepA, terms[6] + stepB, answer + 1, answer - 1, answer + stepA],
    explanation: `הסדרה בנויה משתי סדרות שמשתלבות: במקומות האי־זוגיים מוסיפים ${stepA} בכל פעם (${terms[0]}, ${terms[2]}, ${terms[4]}, ${terms[6]}), ובמקומות הזוגיים ${stepB > 0 ? 'מוסיפים' : 'מחסירים'} ${Math.abs(stepB)} (${terms[1]}, ${terms[3]}, ${terms[5]}). לכן האיבר הבא הוא ${terms[5]} ${stepB > 0 ? '+' : '-'} ${Math.abs(stepB)} = ${answer}.`,
  }
}

const fractions: Array<{ num: number; den: number; name: string }> = [
  { num: 1, den: 2, name: 'חצי' },
  { num: 1, den: 3, name: 'שליש' },
  { num: 2, den: 3, name: 'שני שלישים' },
  { num: 1, den: 4, name: 'רבע' },
  { num: 3, den: 4, name: 'שלושה רבעים' },
  { num: 1, den: 5, name: 'חמישית' },
  { num: 2, den: 5, name: 'שתי חמישיות' },
  { num: 3, den: 5, name: 'שלוש חמישיות' },
  { num: 1, den: 10, name: 'עשירית' },
  { num: 3, den: 10, name: 'שלוש עשיריות' },
]

const fractionOf = (rng: Rng): Draft => {
  const fraction = pick(rng, fractions)
  const unit = randInt(rng, 2, 16)
  const total = fraction.den * unit
  const answer = fraction.num * unit

  return {
    skill: 'שברים',
    difficulty: fraction.num === 1 ? 1 : 2,
    prompt: `כמה זה ${fraction.name} מ${maqaf}${total}?`,
    correct: answer,
    wrong: [unit, total - answer, answer + fraction.num, answer + unit, answer - 1, answer + 1],
    explanation:
      fraction.num === 1
        ? `${total} ÷ ${fraction.den} = ${answer}.`
        : `קודם מחלקים: ${total} ÷ ${fraction.den} = ${unit}, ואז מכפילים ב־${fraction.num}: ${unit} × ${fraction.num} = ${answer}.`,
  }
}

const percentOf = (rng: Rng): Draft => {
  const percent = pick(rng, [5, 10, 15, 20, 25, 30, 40, 50, 60, 75])
  const total = 20 * randInt(rng, 2, 15)
  const answer = (total * percent) / 100

  return {
    skill: 'אחוזים',
    difficulty: 2,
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
      prompt: `מחיר מוצר ${increase ? 'עלה' : 'ירד'} מ${maqaf}${price} שקלים ל${maqaf}${newPrice} שקלים. בכמה אחוזים ${increase ? 'עלה' : 'ירד'} המחיר?`,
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
    prompt: `מחיר מקורי של חולצה הוא ${price} שקלים. יש הנחה של ${percent}%. כמה שקלים ישלמו על החולצה?`,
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
    difficulty: 2,
    prompt: `${person.name} בת ${now}. אמה מבוגרת ממנה ב${maqaf}${gap} שנים. בעוד ${years} שנים, בת כמה תהיה האם?`,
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
    prompt: `האב מבוגר פי ${times} מבנו, וההפרש בין גיליהם ${gap} שנים. בן כמה הבן?`,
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
    difficulty: 2,
    prompt: `על כל ${a} ${first} יש ${b} ${second}. אם יש ${a * times} ${first}, כמה ${second} יש?`,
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
    prompt: `מחלקים ${total} שקלים בין דנה לרון כך שעל כל ${a} שקלים שדנה מקבלת, רון מקבל ${b} שקלים. כמה שקלים מקבל רון?`,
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
        difficulty: 2,
        prompt: `מהו הממוצע של המספרים ${numbers.join(', ')}?`,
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
      prompt: `הממוצע של שלושה מספרים הוא ${mean}. שניים מהם הם ${x} ו${maqaf}${y}. מהו המספר השלישי?`,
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
    prompt: `הממוצע של ${person.name} בשלושה מבחנים הוא ${first}. איזה ציון ${byGender(person, 'עליו', 'עליה')} לקבל במבחן הרביעי כדי שהממוצע בארבעת המבחנים יהיה ${target}?`,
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
      skill: 'בעיות',
      difficulty: 2,
      prompt: `מכונית נוסעת במהירות קבועה של ${v} קמ״ש. כמה קילומטרים תעבור בתוך ${hours} שעות?`,
      correct: v * hours,
      wrong: [v + hours, v * (hours + 1), v * (hours - 1), v * hours + 10, v * hours - 10],
      explanation: `מרחק הוא מהירות כפול זמן: ${v} × ${hours} = ${v * hours} ק״מ.`,
    }
  }

  return {
    skill: 'בעיות',
    difficulty: 2,
    prompt: `מכונית נוסעת במהירות קבועה של ${v} קמ״ש. כמה שעות תימשך נסיעה של ${v * hours} ק״מ?`,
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
    skill: 'בעיות',
    difficulty: 3,
    prompt: `רוכב אופניים נסע ${hoursText(t1)} במהירות ${v1} קמ״ש, ולאחר מכן ${hoursText(t2)} במהירות ${v2} קמ״ש. כמה קילומטרים עבר בסך הכול?`,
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
      prompt: `היקף מלבן הוא ${perimeter} ס״מ ואורכו ${length} ס״מ. מהו שטחו בסמ״ר?`,
      correct: length * width,
      wrong: [length + width, length * width + length, length * width - width, 2 * length * width, perimeter * length / 2],
      explanation: `חצי מההיקף הוא ${perimeter / 2}, ולכן הרוחב הוא ${perimeter / 2} - ${length} = ${width}. השטח הוא ${length} × ${width} = ${length * width}.`,
    }
  }

  const area = length * width

  return {
    skill: 'גיאומטריה',
    difficulty: 3,
    prompt: `שטח מלבן הוא ${area} סמ״ר ואחת מצלעותיו ${length} ס״מ. מהו היקפו בס״מ?`,
    correct: 2 * (length + width),
    wrong: [length + width, 4 * length, area + length, 2 * area / length + length, 2 * (length + width) + 4],
    explanation: `הצלע השנייה היא ${area} ÷ ${length} = ${width}. ההיקף הוא 2 × (${length} + ${width}) = ${2 * (length + width)}.`,
  }
}

const square = (rng: Rng): Draft => {
  const side = randInt(rng, 3, 16)

  if (rng() < 0.6) {
    return {
      skill: 'גיאומטריה',
      difficulty: 1,
      prompt: `היקף ריבוע הוא ${4 * side} ס״מ. מהו אורך צלע אחת בס״מ?`,
      correct: side,
      wrong: [2 * side, side + 4, side - 2, 4 * side - 4, side * side],
      explanation: `לריבוע ארבע צלעות שוות, ולכן ${4 * side} ÷ 4 = ${side}.`,
    }
  }

  return {
    skill: 'גיאומטריה',
    difficulty: 2,
    prompt: `שטח ריבוע הוא ${side * side} סמ״ר. מהו היקפו בס״מ?`,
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
  const intro = `${item1} עולה ${p} שקלים ו${item2} עולה ${q} שקלים. `
  const buying = `${k} ${items1} ו${maqaf}${m} ${items2}`

  if (rng() < 0.5) {
    return {
      skill: 'בעיות',
      difficulty: 2,
      prompt: `${intro}כמה שקלים ישלם מי שקונה ${buying}?`,
      correct: total,
      wrong: [(k + m) * p, (k + m) * q, total + p, total - q, p + q],
      explanation: `${k} × ${p} = ${k * p}, ${m} × ${q} = ${m * q}. ביחד ${total} שקלים.`,
    }
  }

  return {
    skill: 'בעיות',
    difficulty: 2,
    prompt: `${intro}מי שקונה ${buying} משלם בשטר של 100 שקלים. כמה שקלים עודף יקבל?`,
    correct: 100 - total,
    wrong: [total, 100 - total + p, 100 - total - q, 100 - (k + m) * p, 100 - total + 10],
    explanation: `המחיר הכולל הוא ${k} × ${p} + ${m} × ${q} = ${total} שקלים. העודף הוא 100 - ${total} = ${100 - total}.`,
  }
}

const leftover = (rng: Rng): Draft | null => {
  const person = pick(rng, people)
  const he = byGender(person, 'הוא', 'היא')

  if (rng() < 0.5) {
    const start = randInt(rng, 30, 90)
    const gave = randInt(rng, 8, 25)
    const got = randInt(rng, 5, 20)

    return {
      skill: 'בעיות',
      difficulty: 1,
      prompt: `ל${person.name} היו ${start} מדבקות. ${he} ${byGender(person, 'נתן', 'נתנה')} ${gave} מדבקות לחברים, ו${byGender(person, 'קיבל', 'קיבלה')} עוד ${got} מדבקות במתנה. כמה מדבקות יש ל${person.name} עכשיו?`,
      correct: start - gave + got,
      wrong: [start + gave + got, start - gave - got, start - gave, start + got, start - gave + got + 10],
      explanation: `${start} - ${gave} = ${start - gave}, ואז ${start - gave} + ${got} = ${start - gave + got}.`,
    }
  }

  const bags = randInt(rng, 3, 8)
  const each = randInt(rng, 6, 15)
  const ate = randInt(rng, 5, bags * each - 5)

  return {
    skill: 'בעיות',
    difficulty: 2,
    prompt: `${person.name} ${byGender(person, 'קנה', 'קנתה')} ${bags} שקיות סוכריות, ובכל שקית ${each} סוכריות. ${he} ${byGender(person, 'אכל', 'אכלה')} ${ate} סוכריות. כמה סוכריות נשארו?`,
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
      prompt: `כאשר מכפילים מספר ב${maqaf}${times} ומוסיפים ${plus}, מתקבל ${result}. מהו המספר?`,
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
    prompt: `סכום שני מספרים עוקבים הוא ${sum}. מהו המספר הקטן מביניהם?`,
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
    skill: 'בעיות',
    difficulty: 3,
    prompt: `${workers} פועלים בונים קיר ב${maqaf}${days} ימים. בכמה ימים יבנו את אותו קיר ${next} פועלים, אם כולם עובדים באותו קצב?`,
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
    prompt: `מבין המספרים 1, 2, 3, …, ${limit}, כמה מתחלקים ב${maqaf}${divisor} ללא שארית?`,
    correct: answer,
    wrong: [answer + 1, answer - 1, answer + 2, answer - 2],
    explanation: `המספרים הם ${divisor}, ${divisor * 2}, ${divisor * 3} וכן הלאה עד ${answer * divisor}. יש ${answer} כאלה.`,
  }
}

const families: FamilySpec[] = [
  { build: mulDiv, count: 5 },
  { build: missing, count: 3 },
  { build: seqArith, count: 4 },
  { build: seqGrow, count: 5 },
  { build: seqGeo, count: 4 },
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

export function generateMathQuestions(takenPrompts: ReadonlySet<string>, firstNumber: number): Question[] {
  return generateFromFamilies(families, 'math', 'm', firstNumber, takenPrompts, 20240601)
}
