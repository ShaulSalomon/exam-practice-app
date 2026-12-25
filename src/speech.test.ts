import { describe, expect, it } from 'vitest'
import { hebrewVoice, speakableText } from './speech'

describe('read aloud', () => {
  it('spells out abbreviations and signs that a speech engine reads wrongly', () => {
    expect(speakableText('נסע 90 קמ״ש, שטח 12 סמ״ר')).toBe('נסע 90 קילומטר לשעה, שטח 12 סנטימטר רבוע')
    expect(speakableText('כנף : מטוס')).toBe('כנף, מטוס')
    expect(speakableText('\u20662, 6, 18, ?\u2069')).toBe('2, 6, 18, ומה הבא')
    expect(speakableText('יום : ___')).not.toContain('_')
  })

  it('picks a Hebrew voice, preferring one on the device', () => {
    const online = { lang: 'he-IL', localService: false }
    const local = { lang: 'iw_IL', localService: true }

    expect(hebrewVoice([{ lang: 'en-US', localService: true }, online, local])).toBe(local)
    expect(hebrewVoice([online])).toBe(online)
    expect(hebrewVoice([{ lang: 'en-US', localService: true }])).toBeUndefined()
  })
})
