import {
  byGender,
  generateFromFamilies,
  ltr,
  people,
  pick,
  randInt,
  shuffleWith,
  type Draft,
  type FamilySpec,
  type Rng,
} from './generatorUtils'
import type { Difficulty, Question } from './types'

const signed = (value: number): string => ltr(value < 0 ? `−${-value}` : value)

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b))

const fraction = (numerator: number, denominator: number): string => {
  const divisor = gcd(numerator, denominator)

  return ltr(`${numerator / divisor}/${denominator / divisor}`)
}

const factorial = (value: number): number => (value <= 1 ? 1 : value * factorial(value - 1))

type Operation = { text: string; apply: (a: number, b: number) => number }

const operations: Operation[] = [
  { text: 'a × b − (a + b)', apply: (a, b) => a * b - (a + b) },
  { text: '2 × a + 3 × b', apply: (a, b) => 2 * a + 3 * b },
  { text: 'a × a − b', apply: (a, b) => a * a - b },
  { text: '(a + b) × (a − b)', apply: (a, b) => (a + b) * (a - b) },
  { text: 'a × b + a', apply: (a, b) => a * b + a },
  { text: '3 × a − 2 × b', apply: (a, b) => 3 * a - 2 * b },
]

const defineOperation = (operation: Operation, short = false): string =>
  `${short ? '' : 'הפעולה ★ מוגדרת כך: '}${ltr(`a ★ b = ${operation.text}`)}${short ? '' : '.'}`

const customSingle = (rng: Rng): Draft | null => {
  const operation = pick(rng, operations)
  const a = randInt(rng, 5, 12)
  const b = randInt(rng, 2, a - 1)
  const answer = operation.apply(a, b)

  if (answer <= 0) {
    return null
  }

  return {
    skill: 'פעולה מוגדרת',
    difficulty: 3,
    prompt: `${defineOperation(operation, true)}\nכמה זה ${ltr(`${a} ★ ${b}`)}?`,
    correct: answer,
    wrong: [operation.apply(b, a), answer + a, answer - b, a * b + a + b, answer + 2],
    explanation: `מציבים ${ltr(`a = ${a}`)} ו־${ltr(`b = ${b}`)} בהגדרה: ${ltr(operation.text)}, ומקבלים ${answer}.`,
  }
}

const customNested = (rng: Rng): Draft | null => {
  const operation = pick(rng, operations)
  const a = randInt(rng, 3, 9)
  const b = randInt(rng, 3, 7)
  const c = randInt(rng, 2, 6)
  const inner = operation.apply(b, c)
  const answer = operation.apply(a, inner)

  if (inner <= 0 || inner > 40 || answer <= 0 || answer > 400) {
    return null
  }

  return {
    skill: 'פעולה מוגדרת',
    difficulty: 4,
    prompt: `${defineOperation(operation)}\nכמה זה ${ltr(`${a} ★ (${b} ★ ${c})`)}?`,
    correct: answer,
    wrong: [operation.apply(operation.apply(a, b), c), operation.apply(inner, a), inner, answer + a, answer - c, answer + 3],
    explanation: `קודם מחשבים את הסוגריים: ${ltr(`${b} ★ ${c} = ${inner}`)}. לאחר מכן ${ltr(`${a} ★ ${inner} = ${answer}`)}.`,
  }
}

const customSolve = (rng: Rng): Draft | null => {
  const operation = pick(rng, operations)
  const x = randInt(rng, 4, 15)
  const b = randInt(rng, 3, 9)
  const result = operation.apply(x, b)
  const solutions = Array.from({ length: 200 }, (_, index) => index + 1).filter((value) => operation.apply(value, b) === result)

  if (result <= 0 || solutions.length !== 1) {
    return null
  }

  return {
    skill: 'פעולה מוגדרת',
    difficulty: 5,
    prompt: `${defineOperation(operation)}\nידוע ש־${ltr(`x ★ ${b} = ${result}`)}. מהו ${ltr('x')}?`,
    correct: x,
    wrong: [x + 1, x - 1, x + 2, x + b, Math.round(result / b), x - 2],
    explanation: `מציבים בהגדרה ומוצאים את המספר שמקיים את השוויון: כאשר ${ltr(`x = ${x}`)} מתקבל ${ltr(`${x} ★ ${b} = ${result}`)}.`,
  }
}

const series = (terms: number[]): string => `השלימו את הסדרה: ${ltr(`${terms.join(', ')}, ?`)}`

const alternatingSeries = (rng: Rng): Draft | null => {
  const factor = pick(rng, [2, 3])
  const step = randInt(rng, 2, 6)
  const terms = [randInt(rng, step + 1, step + 7)]

  for (let index = 1; index < 7; index += 1) {
    const last = terms[index - 1]
    terms.push(index % 2 === 1 ? last * factor : last - step)
  }

  if (terms.some((term, index) => term <= 0 || term > 700 || terms.indexOf(term) !== index)) {
    return null
  }

  const answer = terms[6]
  const shown = terms.slice(0, 6)
  const last = shown[5]

  return {
    skill: 'סדרות',
    difficulty: 3,
    prompt: `מה המספר הבא?\n${ltr(`${shown.join(', ')}, ?`)}`,
    correct: answer,
    wrong: [last * factor, last + step, answer + factor, answer - step, answer + 1],
    explanation: `הסדרה מפעילה לסירוגין כפל ב־${factor} וחיסור ${step}. הפעולה הבאה היא חיסור: ${ltr(`${last} − ${step} = ${answer}`)}.`,
  }
}

const growingSeries = (rng: Rng): Draft => {
  const start = randInt(rng, 2, 9)

  if (rng() < 0.5) {
    const gap = randInt(rng, 1, 4)
    const gaps = Array.from({ length: 6 }, (_, index) => gap * 2 ** index)
    const terms = gaps.reduce((list, value) => [...list, list[list.length - 1] + value], [start])
    const answer = terms[5]

    return {
      skill: 'סדרות',
      difficulty: 4,
      prompt: series(terms.slice(0, 5)),
      correct: answer,
      wrong: [terms[4] + gaps[3], answer + gap, answer - gap, terms[4] * 2, answer + 2],
      explanation: `ההפרשים הם ${ltr(gaps.slice(0, 4).join(', '))} וכל הפרש כפול מקודמו. ההפרש הבא הוא ${gaps[4]}.`,
    }
  }

  const shift = randInt(rng, -1, 9)
  const first = randInt(rng, 2, 6)
  const terms = Array.from({ length: 6 }, (_, index) => (first + index) ** 2 + shift)
  const answer = terms[5]

  return {
    skill: 'סדרות',
    difficulty: 4,
    prompt: series(terms.slice(0, 5)),
    correct: answer,
    wrong: [terms[4] + (terms[4] - terms[3]), answer + 1, answer - 1, answer + 2, answer - shift + 1],
    explanation: `כל איבר הוא מספר ריבועי ${shift >= 0 ? `ועוד ${shift}` : `פחות ${-shift}`}: מתחילים מ־${ltr(`${first} × ${first}`)} ועולים באחד בכל צעד. האיבר הבא הוא ${answer}.`,
  }
}

const hardSeries = (rng: Rng): Draft | null => {
  if (rng() < 0.5) {
    const factor = pick(rng, [2, 3])
    const terms = [randInt(rng, 1, 6)]

    for (let index = 1; index < 6; index += 1) {
      terms.push(terms[index - 1] * factor + index)
    }

    if (terms[5] > 2000) {
      return null
    }

    const answer = terms[5]

    return {
      skill: 'סדרות',
      difficulty: 5,
      prompt: series(terms.slice(0, 5)),
      correct: answer,
      wrong: [terms[4] * factor, terms[4] * factor + 4, answer + 1, answer + factor, answer - factor],
      explanation: `כופלים את האיבר הקודם ב־${factor} ומוסיפים מספר שגדל באחד בכל צעד (1, 2, 3 וכן הלאה): ${ltr(`${terms[4]} × ${factor} + 5 = ${answer}`)}.`,
    }
  }

  const extra = pick(rng, [-2, -1, 1, 2, 3])
  const terms = [randInt(rng, 2, 7), randInt(rng, 5, 11)]

  while (terms.length < 7) {
    terms.push(terms[terms.length - 1] + terms[terms.length - 2] + extra)
  }

  const answer = terms[6]

  return {
    skill: 'סדרות',
    difficulty: 5,
    prompt: series(terms.slice(0, 6)),
    correct: answer,
    wrong: [answer - extra, answer + extra, terms[5] + (terms[5] - terms[4]), answer + 2, answer - 3],
    explanation: `כל איבר הוא סכום שני הקודמים ${extra > 0 ? `ועוד ${extra}` : `פחות ${-extra}`}: ${ltr(`${terms[5]} + ${terms[4]} ${extra > 0 ? '+' : '−'} ${Math.abs(extra)} = ${answer}`)}.`,
  }
}

const reversePercent = (rng: Rng): Draft | null => {
  const original = 20 * randInt(rng, 3, 20)
  const percent = pick(rng, [10, 20, 25, 30, 40])
  const increase = rng() < 0.4
  const final = (original * (increase ? 100 + percent : 100 - percent)) / 100

  if (!Number.isInteger(final)) {
    return null
  }

  return {
    skill: 'אחוזים',
    difficulty: 3,
    prompt: `אחרי ${increase ? 'עלייה' : 'הנחה'} של ${percent}%,\nאופניים עולים ${final} שקלים.\nכמה הם עלו לפני כן?`,
    correct: original,
    wrong: [
      Math.round((final * (increase ? 100 - percent : 100 + percent)) / 100),
      final + percent,
      final - percent,
      original + 20,
      original - 10,
    ],
    explanation: `המחיר החדש הוא ${increase ? 100 + percent : 100 - percent}% מהמחיר המקורי, ולכן המקורי הוא ${ltr(`${final} ÷ ${(increase ? 100 + percent : 100 - percent) / 100} = ${original}`)}.`,
  }
}

const changeText = (percent: number): string =>
  percent === 0 ? 'לא השתנה' : percent > 0 ? `עלה ב־${percent}%` : `ירד ב־${-percent}%`

const percentChain = (rng: Rng): Draft | null => {
  const up = pick(rng, [10, 20, 25, 30, 40, 50, 60])
  const down = pick(rng, [10, 20, 25, 30, 40, 50])
  const total = ((100 + up) * (100 - down)) / 100 - 100

  if (!Number.isInteger(total)) {
    return null
  }

  const wrong = [up - down, -total, total + 5, total - 10, 0].filter((value) => value !== total)

  return {
    skill: 'אחוזים',
    difficulty: 4,
    prompt: `מחיר מוצר עלה ב־${up}%, ולאחר מכן המחיר החדש ירד ב־${down}%. מה קרה למחיר בסך הכול?`,
    correct: changeText(total),
    wrong: wrong.map(changeText),
    explanation: `מניחים מחיר של 100. לאחר העלייה המחיר ${100 + up}, ו־${down}% ממנו הם ${((100 + up) * down) / 100}. המחיר הסופי הוא ${100 + total}.`,
    key: `chain|${up}|${down}`,
  }
}

const squareGrowth = (rng: Rng): Draft => {
  const percent = pick(rng, [10, 20, 30, 40, 50, 100])
  const answer = ((100 + percent) ** 2 - 10000) / 100

  return {
    skill: 'גיאומטריה',
    difficulty: 4,
    prompt: `צלע של ריבוע הוארכה ב־${percent}%. בכמה אחוזים גדל שטחו?`,
    correct: `${answer}%`,
    wrong: [`${percent}%`, `${percent * 2}%`, `${100 + answer}%`, `${answer + 10}%`, `${(percent * percent) / 100}%`],
    explanation: `מניחים צלע של 10 ושטח של 100. הצלע החדשה היא ${(100 + percent) / 10}, השטח החדש הוא ${(100 + percent) ** 2 / 100}, ולכן השטח גדל ב־${answer}%.`,
  }
}

const towards = (rng: Rng): Draft => {
  const first = 5 * randInt(rng, 8, 18)
  const second = 5 * randInt(rng, 8, 18)
  const hours = randInt(rng, 2, 5)
  const distance = (first + second) * hours

  return {
    skill: 'תנועה',
    difficulty: 3,
    prompt: `בין שתי ערים ${distance} ק״מ.\nשתי מכוניות נוסעות זו אל זו:\nאחת ${first} קמ״ש, השנייה ${second} קמ״ש.\nאחרי כמה שעות ייפגשו?`,
    correct: hours,
    wrong: [hours + 1, hours - 1, hours * 2, Math.round(distance / Math.max(first, second)), hours + 2],
    explanation: `בכל שעה המרחק ביניהן קטן ב־${ltr(`${first} + ${second} = ${first + second}`)} ק״מ, ולכן ${ltr(`${distance} ÷ ${first + second} = ${hours}`)}.`,
  }
}

const catchUp = (rng: Rng): Draft | null => {
  const slow = randInt(rng, 8, 20)
  const fast = slow + randInt(rng, 3, 10)
  const head = randInt(rng, 1, 3)
  const time = (slow * head) / (fast - slow)

  if (!Number.isInteger(time) || time < 2) {
    return null
  }

  return {
    skill: 'תנועה',
    difficulty: 4,
    prompt: `רוכבת אופניים יוצאת לדרך במהירות ${slow} קמ״ש. ${head === 1 ? 'כעבור שעה' : head === 2 ? 'כעבור שעתיים' : 'כעבור 3 שעות'} יוצא אחריה רוכב מאותה נקודה במהירות ${fast} קמ״ש. כמה שעות לאחר יציאתו ישיג אותה?`,
    correct: time,
    wrong: [time + head, time - 1, time + 1, Math.round((fast * head) / slow), time * 2],
    explanation: `כשהרוכב יוצא היא כבר ${slow * head} ק״מ לפניו. בכל שעה הפער קטן ב־${fast - slow} ק״מ, ולכן ${ltr(`${slow * head} ÷ ${fast - slow} = ${time}`)}.`,
  }
}

const together = (rng: Rng): Draft | null => {
  const first = randInt(rng, 3, 30)
  const second = randInt(rng, first + 1, 60)
  const hours = (first * second) / (first + second)

  if (!Number.isInteger(hours)) {
    return null
  }

  return {
    skill: 'הספק',
    difficulty: 4,
    prompt: `ברז אחד ממלא בריכה ב־${first} שעות, וברז שני ממלא אותה ב־${second} שעות. בכמה שעות ימלאו שני הברזים יחד את הבריכה?`,
    correct: hours,
    wrong: [Math.round((first + second) / 2), second - first, first - 1, hours + 1, hours + 2, first + second],
    explanation: `ב־${first * second} שעות ממלא הברז הראשון ${second} בריכות והשני ${first}, יחד ${first + second} בריכות. לכן בריכה אחת נמלאת ב־${ltr(`${first * second} ÷ ${first + second} = ${hours}`)} שעות.`,
  }
}

const numberTable = (rng: Rng): Draft => {
  const factor = pick(rng, [-4, -3, -2, 3, 4])
  const divisor = pick(rng, [-2, 2])
  const starts = shuffleWith(rng, [-20, -14, -12, -8, -6, 4, 6, 10, 16, 18]).slice(0, 3)
  const rows = starts.map((start) => [start, start * factor, (start * factor) / divisor])
  const answer = rows[2][2]
  const show = (value: number) => (value < 0 ? `−${-value}` : String(value))
  const table = rows.map((row, index) => ltr(row.map((value, column) => (index === 2 && column === 2 ? '?' : show(value))).join('  |  ')))

  return {
    skill: 'חוקיות בטבלה',
    difficulty: 4,
    prompt: `מצאו את החוקיות בשורות הטבלה. איזה מספר חסר?\n${table.join('\n')}`,
    correct: signed(answer),
    wrong: [signed(-answer), signed(answer * 2), signed(rows[2][1] * divisor), signed(answer + factor)],
    explanation: `בכל שורה המספר האמצעי הוא השמאלי כפול ${signed(factor)}, והימני הוא האמצעי חלקי ${signed(divisor)}.`,
  }
}

type Statement = { text: string; holds: (values: number[]) => boolean }

const partitions = (total: number, count: number, minimum = 1): number[][] => {
  if (count === 1) {
    return total >= minimum ? [[total]] : []
  }

  const result: number[][] = []

  for (let value = minimum; value * count <= total; value += 1) {
    result.push(...partitions(total - value, count - 1, value).map((rest) => [value, ...rest]))
  }

  return result
}

const countWords: Record<number, string> = { 3: 'שלושה', 4: 'ארבעה' }

const necessary =
  (count: 3 | 4, difficulty: Difficulty) =>
  (rng: Rng): Draft | null => {
    const total = count === 3 ? randInt(rng, 5, 12) : randInt(rng, 6, 14)
    const solutions = partitions(total, count)
    const target = randInt(rng, 1, 4)
    const bound = randInt(rng, 3, total - 1)
    const statements: Statement[] = [
      { text: 'לפחות שניים מהמספרים שווים זה לזה', holds: (v) => new Set(v).size < v.length },
      { text: `לפחות אחד המספרים הוא ${target}`, holds: (v) => v.includes(target) },
      { text: 'כל המספרים אי־זוגיים', holds: (v) => v.every((x) => x % 2 === 1) },
      { text: 'לפחות אחד המספרים זוגי', holds: (v) => v.some((x) => x % 2 === 0) },
      { text: 'לפחות אחד המספרים אי־זוגי', holds: (v) => v.some((x) => x % 2 === 1) },
      { text: `מכפלת המספרים גדולה מ־${bound}`, holds: (v) => v.reduce((a, b) => a * b, 1) > bound },
      { text: `אף מספר אינו גדול מ־${bound}`, holds: (v) => Math.max(...v) <= bound },
      { text: `לפחות אחד המספרים קטן מ־${target + 1}`, holds: (v) => Math.min(...v) < target + 1 },
      { text: `לפחות אחד המספרים גדול מ־${target}`, holds: (v) => Math.max(...v) > target },
    ]
    const shuffled = shuffleWith(rng, statements)
    const correct = shuffled.find((statement) => solutions.every(statement.holds))
    // Wrong statements hold in some cases but not all, so none of them can be dismissed at once.
    const wrong = shuffled.filter(
      (statement) => !solutions.every(statement.holds) && solutions.some(statement.holds),
    )

    if (!correct || wrong.length < 3) {
      return null
    }

    const example = (statement: Statement) => ltr((solutions.find((v) => !statement.holds(v)) as number[]).join(' + '))
    const chosen = wrong.slice(0, 3)

    return {
      skill: 'מה נכון בהכרח',
      difficulty,
      prompt: `סכום ${countWords[count]} מספרים שלמים וחיוביים הוא ${total}. איזו מהטענות נכונה בהכרח?`,
      correct: correct.text,
      wrong: chosen.map((statement) => statement.text),
      explanation: `הטענה "${correct.text}" מתקיימת בכל האפשרויות. לשאר יש דוגמה נגדית: ${chosen.map((statement) => `"${statement.text}" – ${example(statement)}`).join('; ')}.`,
      key: `necessary|${count}|${total}|${correct.text}`,
    }
  }

const smallestRemainder = (rng: Rng): Draft => {
  const divisors = shuffleWith(rng, [3, 4, 5, 6, 7, 8]).slice(0, 3).sort((a, b) => a - b)
  const remainder = randInt(rng, 1, divisors[0] - 1)
  const common = divisors.reduce((a, b) => (a * b) / gcd(a, b))
  const answer = common + remainder

  return {
    skill: 'חלוקה ושאריות',
    difficulty: 3,
    prompt: `מחלקים מספר ב־${divisors[0]}, ב־${divisors[1]} וב־${divisors[2]}.\nתמיד נשארת שארית ${remainder}.\nמה המספר הכי קטן כזה, שגדול מ־${divisors[2]}?`,
    correct: answer,
    wrong: [common, answer + common, divisors[0] * divisors[1] * divisors[2] + remainder, common - remainder, answer + 1],
    explanation: `המספר הקטן ביותר שמתחלק בשלושתם הוא ${common}. מוסיפים את השארית: ${ltr(`${common} + ${remainder} = ${answer}`)}.`,
  }
}

const remainderDivisor = (rng: Rng): Draft | null => {
  const p = pick(rng, [3, 5, 7, 9, 11])
  const q = pick(rng, [4, 6, 8, 10, 12, 14])
  const r = randInt(rng, 2, q - 1)

  if (gcd(p, q) !== 1 || gcd(q, r) === 1) {
    return null
  }

  const solutions = Array.from({ length: 3000 }, (_, index) => index + 1).filter((x) => x % p === 0 && x % q === r)
  const answer = solutions.reduce(gcd)
  const distractors = [p, p * q, q, p * r, answer * 2, r].filter((value) => value !== answer)

  return {
    skill: 'חלוקה ושאריות',
    difficulty: 5,
    prompt: `${ltr('x')} מתחלק ב־${p} ללא שארית. שארית החלוקה של ${ltr('x')} ב־${q} היא ${r}.\nמהו המספר הגדול ביותר מבין הבאים, ש־${ltr('x')} בהכרח מתחלק בו?`,
    correct: answer,
    wrong: distractors,
    explanation: `המספרים המתאימים הם ${ltr(solutions.slice(0, 4).join(', '))} וכן הלאה. המספר הגדול ביותר שמחלק את כולם הוא ${answer}.`,
  }
}

const rabbitGrid = (rng: Rng): Draft => {
  const times = randInt(rng, 2, 5)
  const favorEven = rng() < 0.5
  const ask = pick(rng, ['odd', 'even', 'anyOdd', 'anyEven'] as const)
  const evenWeight = favorEven ? times : 1
  const oddWeight = favorEven ? 1 : times
  const total = 4 * evenWeight + 4 * oddWeight
  const number = ask === 'odd' ? pick(rng, [1, 3, 5, 7]) : pick(rng, [2, 4, 6, 8])
  const weight = ask === 'odd' ? oddWeight : ask === 'even' ? evenWeight : ask === 'anyOdd' ? 4 * oddWeight : 4 * evenWeight
  const question =
    ask === 'anyOdd' || ask === 'anyEven'
      ? `מה הסיכוי שהארנבת תקפוץ למשבצת ${ask === 'anyOdd' ? 'אי־זוגית' : 'זוגית'} כלשהי?`
      : `מה הסיכוי שהארנבת תקפוץ למשבצת שמספרה ${number}?`
  const correct = fraction(weight, total)
  const wrong = [
    fraction(1, 8),
    fraction(1, 2),
    fraction(weight, total + 4),
    fraction(1, total),
    fraction(total - weight, total),
    fraction(times, total),
    fraction(1, times + 1),
    fraction(1, times),
  ]

  return {
    skill: 'הסתברות',
    difficulty: 5,
    prompt: `בלוח של ${ltr('3×3')} משבצות, ארנבת קופצת מהמשבצת האמצעית לאחת מ־8 המשבצות האחרות, הממוספרות 1 עד 8. הסיכוי לקפוץ לכל אחת מהמשבצות ה${favorEven ? 'זוגיות' : 'אי־זוגיות'} גדול פי ${times} מהסיכוי לקפוץ לכל אחת מהמשבצות ה${favorEven ? 'אי־זוגיות' : 'זוגיות'}. ${question}`,
    correct,
    wrong,
    explanation: `נותנים חלק אחד לכל משבצת ${favorEven ? 'אי־זוגית' : 'זוגית'} ו־${times} חלקים לכל משבצת ${favorEven ? 'זוגית' : 'אי־זוגית'}: בסך הכול ${total} חלקים. לאירוע המבוקש ${weight === 1 ? 'חלק אחד' : `${weight} חלקים`}, כלומר ${correct}.`,
  }
}

const balls = (rng: Rng): Draft => {
  const red = randInt(rng, 2, 6)
  const blue = randInt(rng, 2, 6)
  const total = red + blue
  const same = rng() < 0.4
  const ways = same ? red * (red - 1) + blue * (blue - 1) : red * (red - 1)
  const all = total * (total - 1)

  return {
    skill: 'הסתברות',
    difficulty: 5,
    prompt: `בשקית ${red} כדורים אדומים ו־${blue} כדורים כחולים. מוציאים שני כדורים בזה אחר זה, בלי להחזיר. מה הסיכוי ש${same ? 'שני הכדורים יהיו באותו צבע' : 'שני הכדורים יהיו אדומים'}?`,
    correct: fraction(ways, all),
    wrong: [
      fraction(red * red, total * total),
      fraction(red, total),
      fraction(red - 1, total - 1),
      fraction(all - ways, all),
      fraction(2 * red - 1, 2 * total - 1),
      fraction(1, total),
    ],
    explanation: `לכדור הראשון ${total} אפשרויות ולשני ${total - 1}, יחד ${all}. מספר האפשרויות המתאימות הוא ${ways}.`,
  }
}

const dice = (rng: Rng): Draft => {
  const sum = randInt(rng, 3, 11)
  const ways = Math.min(sum - 1, 13 - sum)

  return {
    skill: 'הסתברות',
    difficulty: 4,
    prompt: `מטילים שתי קוביות משחק רגילות. מה הסיכוי שסכום המספרים יהיה ${sum}?`,
    correct: fraction(ways, 36),
    wrong: [fraction(1, 11), fraction(1, 6), fraction(sum, 36), fraction(ways, 12), fraction(ways + 1, 36), fraction(1, sum)],
    explanation: `יש 36 תוצאות אפשריות, ומתוכן ${ways} נותנות סכום ${sum}.`,
  }
}

const handshakes = (rng: Rng): Draft => {
  const count = randInt(rng, 6, 15)
  const answer = (count * (count - 1)) / 2

  return {
    skill: 'צירופים',
    difficulty: 3,
    prompt: `${count} ילדים משחקים שח.\nכל ילד משחק פעם אחת נגד כל אחד.\nכמה משחקים יש?`,
    correct: answer,
    wrong: [count * (count - 1), count * 2, answer + count, answer - count, (count * count) / 2],
    explanation: `כל ילד משחק ${count - 1} משחקים. ${ltr(`${count} × ${count - 1}`)} סופר כל משחק פעמיים, ולכן מחלקים ב־2: ${answer}.`,
  }
}

const digitNumbers =
  (withZero: boolean, difficulty: Difficulty) =>
  (rng: Rng): Draft => {
    const size = randInt(rng, 4, 6)
    const digits = [
      ...(withZero ? [0] : []),
      ...shuffleWith(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, withZero ? size - 1 : size),
    ].sort((a, b) => a - b)
    const answer = (withZero ? size - 1 : size) * (size - 1) * (size - 2)

    return {
      skill: 'צירופים',
      difficulty,
      prompt: `כמה מספרים תלת־ספרתיים אפשר להרכיב מהספרות ${ltr(digits.join(', '))}, בלי להשתמש באותה ספרה פעמיים?`,
      correct: answer,
      wrong: [size * (size - 1) * (size - 2), size ** 3, size * 3, (size - 1) ** 3, answer / 2, answer + size],
      explanation: withZero
        ? `לספרת המאות ${size - 1} אפשרויות (לא 0), לעשרות ${size - 1} ולאחדות ${size - 2}: ${ltr(`${size - 1} × ${size - 1} × ${size - 2} = ${answer}`)}.`
        : `${ltr(`${size} × ${size - 1} × ${size - 2} = ${answer}`)}.`,
    }
  }

const arrangements = (rng: Rng): Draft => {
  const count = randInt(rng, 4, 6)
  const [first, second] = shuffleWith(rng, people).slice(0, 2)
  const apart = rng() < 0.5
  const adjacent = 2 * factorial(count - 1)
  const answer = apart ? factorial(count) - adjacent : adjacent

  return {
    skill: 'צירופים',
    difficulty: 5,
    prompt: `${count} ילדים, ביניהם ${first.name} ו${second.name}, עומדים בשורה. בכמה סדרים שונים אפשר לסדר אותם כך ש${first.name} ו${second.name} ${apart ? 'לא יעמדו' : 'יעמדו'} זה ליד זה?`,
    correct: answer,
    wrong: [factorial(count), factorial(count - 1), apart ? adjacent : factorial(count) - adjacent, factorial(count - 2) * 2, answer / 2, answer + factorial(count - 2)],
    explanation: `כשהשניים צמודים מתייחסים אליהם כאל יחידה אחת: ${factorial(count - 1)} סדרים, כפול 2 לסדר הפנימי, כלומר ${adjacent}.${apart ? ` מחסרים מכל ${factorial(count)} הסדרים ומקבלים ${answer}.` : ''}`,
  }
}

const agePast = (rng: Rng): Draft | null => {
  const times = pick(rng, [3, 4, 5])
  const child = randInt(rng, 9, 16)
  const parent = randInt(rng, 34, 52)
  const years = (times * child - parent) / (times - 1)

  if (!Number.isInteger(years) || years < 2 || years >= child) {
    return null
  }

  const person = pick(rng, people)

  return {
    skill: 'גיל ומספרים',
    difficulty: 4,
    prompt: `${person.name} ${byGender(person, 'בן', 'בת')} ${child} ו${byGender(person, 'אביו', 'אביה')} בן ${parent}. לפני כמה שנים היה האב מבוגר פי ${times} מ${byGender(person, 'בנו', 'בתו')}?`,
    correct: years,
    wrong: [years + 1, years - 1, years + 2, Math.round(parent / times), child - years],
    explanation: `לפני ${years} שנים: ${person.name} ${byGender(person, 'בן', 'בת')} ${child - years} והאב בן ${parent - years}, ואכן ${ltr(`${child - years} × ${times} = ${parent - years}`)}.`,
  }
}

const weightedAverage = (rng: Rng): Draft | null => {
  const first = pick(rng, [8, 10, 12, 15, 18, 20])
  const second = pick(rng, [10, 12, 15, 20, 24, 30])
  const x = randInt(rng, 62, 94)
  const y = randInt(rng, 62, 94)
  const average = (first * x + second * y) / (first + second)

  if (first === second || Math.abs(x - y) < 5 || !Number.isInteger(average)) {
    return null
  }

  return {
    skill: 'חקר מידע',
    difficulty: 4,
    prompt: `בקבוצה אחת ${first} תלמידים והציון הממוצע שלהם ${x}. בקבוצה שנייה ${second} תלמידים והציון הממוצע שלהם ${y}. מה הממוצע של כל התלמידים יחד?`,
    correct: average,
    wrong: [Math.round((x + y) / 2), x + y - average, average + 1, average - 2, average + 3],
    explanation: `סכום הציונים הוא ${ltr(`${first} × ${x} + ${second} × ${y} = ${first * x + second * y}`)}, ומחלקים ב־${first + second} תלמידים: ${average}.`,
  }
}

const families: FamilySpec[] = [
  { build: customSingle, count: 5 },
  { build: alternatingSeries, count: 7 },
  { build: reversePercent, count: 5 },
  { build: handshakes, count: 3 },
  { build: towards, count: 4 },
  { build: smallestRemainder, count: 4 },
  { build: customNested, count: 6 },
  { build: growingSeries, count: 6 },
  { build: percentChain, count: 5 },
  { build: squareGrowth, count: 3 },
  { build: together, count: 5 },
  { build: catchUp, count: 4 },
  { build: numberTable, count: 5 },
  { build: necessary(3, 4), count: 7 },
  { build: agePast, count: 4 },
  { build: weightedAverage, count: 4 },
  { build: digitNumbers(false, 4), count: 3 },
  { build: dice, count: 4 },
  { build: customSolve, count: 6 },
  { build: hardSeries, count: 7 },
  { build: remainderDivisor, count: 8 },
  { build: necessary(4, 5), count: 6 },
  { build: rabbitGrid, count: 8 },
  { build: balls, count: 6 },
  { build: arrangements, count: 5 },
  { build: digitNumbers(true, 5), count: 3 },
]

export function generateAdvancedMathQuestions(takenPrompts: ReadonlySet<string>): Question[] {
  return generateFromFamilies(families, 'math', 'ma-', 1, takenPrompts, 20261201)
}
