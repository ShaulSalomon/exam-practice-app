// Written forms that a speech engine reads wrongly, or not at all.
const spokenForms: Array<[RegExp, string]> = [
  [/[\u2066-\u2069•]/g, ''],
  [/קמ״ש/g, 'קילומטר לשעה'],
  [/ק״מ/g, 'קילומטר'],
  [/סמ״ר/g, 'סנטימטר רבוע'],
  [/ס״מ/g, 'סנטימטר'],
  [/_{2,}/g, ' חסר '],
  [/, \?/g, ', ומה הבא'],
  [/ : /g, ', '],
  [/\|/g, ', '],
  [/★/g, ' כוכב '],
  [/×/g, ' כפול '],
  [/÷/g, ' לחלק ל '],
  [/\+/g, ' ועוד '],
  [/−/g, ' פחות '],
  [/=/g, ' שווה '],
]

export const speakableText = (text: string): string =>
  spokenForms.reduce((result, [pattern, spoken]) => result.replace(pattern, spoken), text)

// An on-device voice is preferred, so that the text does not leave the device. "iw" is the old code for Hebrew.
export function hebrewVoice<T extends { lang: string; localService: boolean }>(voices: readonly T[]): T | undefined {
  const hebrew = voices.filter((voice) => /^(he|iw)([-_]|$)/i.test(voice.lang))

  return hebrew.find((voice) => voice.localService) ?? hebrew[0]
}
