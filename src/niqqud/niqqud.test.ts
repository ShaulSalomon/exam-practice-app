import { describe, expect, it } from 'vitest'
import appCode from '../App.tsx?raw'
import { addNiqqud, stripNiqqud } from './niqqud'
import { niqqudSources } from './sources'
import vocalized from './niqqud.json'

describe('niqqud', () => {
  it('has a vocalized form of every interface text and every question up to level 3', () => {
    // A failure means that texts changed: run scripts/niqqud.py again.
    expect(niqqudSources(appCode).filter((text) => addNiqqud(text) === text)).toEqual([])
    expect(vocalized).toHaveLength(niqqudSources(appCode).length)
  })

  it('only adds vowel points, never changing the letters', () => {
    expect(addNiqqud('שאלה {0} מתוך {1}')).not.toBe('שאלה {0} מתוך {1}')
    expect(stripNiqqud(addNiqqud('שאלה {0} מתוך {1}'))).toBe('שאלה {0} מתוך {1}')
    expect(stripNiqqud('בְּ־8 ק״מ')).toBe('ב־8 ק״מ')
  })
})
