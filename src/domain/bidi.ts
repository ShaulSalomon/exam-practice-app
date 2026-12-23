const operand = String.raw`\(*[−-]?(?:\d+(?:\.\d+)?%?|\b[abx]\b|__)\)*`
const expression = String.raw`${operand}(?:\s*[×÷+=★−-]\s*${operand})+`
const numberList = String.raw`(?:\d+, ){2,}(?:\d+|__|\?)`
const mathRuns = new RegExp(`${expression}|${numberList}`, 'g')

// Without isolation, the right-to-left layout displays "7 × 8 = 56" as "56 = 8 × 7".
export function isolateMath(text: string): string {
  // Text that a generator already isolated is left as it is.
  return text
    .split(/(\u2066[^\u2069]*\u2069)/)
    .map((part) => (part.startsWith('\u2066') ? part : part.replace(mathRuns, '\u2066$&\u2069')))
    .join('')
}
