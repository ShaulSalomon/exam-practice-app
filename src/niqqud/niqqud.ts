import vocalized from './niqqud.json'

// Vowel points, dagesh and cantillation marks (not maqaf or geresh, which are punctuation).
export const stripNiqqud = (text: string): string => text.replace(/[\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g, '')

// The file holds only vocalized texts; the plain form of each one is its lookup key.
const byPlainText = new Map((vocalized as string[]).map((text) => [stripNiqqud(text), text]))

export const addNiqqud = (text: string): string => byPlainText.get(text) ?? text
