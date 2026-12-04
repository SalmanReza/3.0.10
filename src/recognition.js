/* v3.0.10 reward text: a dictionary line is written from the prayer just
   completed, in English or Bangla. It appears only after Mark Complete.
   The old fixed dhikr, Qur’an 23:1 card and voluntary quote list are gone.
   The Settings toggle and timers for how long the line stays are kept. */

import { pickLine, forEachDictionaryLine, REWARD_COUNT } from './dictionary/pick.js';

export const PHRASE_RANK = Object.freeze(['fard', 'sunnah', 'nafl', 'voluntary']);

/** Kept only so older tests can import the name. The old fixed phrases are unused. */
export const PHRASES = Object.freeze({});
export const DAY_VERSE = null;

export function rewardCategory({ kinds = [], allFive = false, recovered = false, other = false, key = '' } = {}) {
  if (allFive) return 'all_five';
  if (recovered) return 'recovered';
  if (other || key === 'other' || key === 'other_nafl') return 'other';
  const top = highestKind(kinds);
  if (top === 'fard') return 'fard';
  if (top === 'sunnah' || top === 'nafl') return 'sunnah_nafl';
  if (top === 'voluntary') return 'voluntary';
  return 'voluntary';
}

export function pickRewardLine({ lang = 'en', kinds, allFive, recovered, other, key, seed, banned = [] } = {}) {
  const cat = rewardCategory({ kinds, allFive, recovered, other, key });
  const prayer = key && key !== 'other' && key !== 'other_nafl' ? key : '';
  return pickLine('reward', lang === 'bn' ? 'bn' : 'en', cat, String(seed || `${cat}|${key}|${Date.now()}`), banned, prayer);
}

/** Shape used by the reward panel: a single language-appropriate sentence. */
export function phraseLines(entry, lang = 'en') {
  if (!entry) return null;
  if (typeof entry === 'string') {
    const picked = pickRewardLine({ lang, kinds: [entry], key: entry, seed: entry });
    return { ar: '', tr: '', meaning: picked.text, text: picked.text, id: picked.id, cat: picked.cat };
  }
  if (entry.text) return { ar: '', tr: '', meaning: entry.text, text: entry.text, id: entry.id || '', cat: entry.cat || '' };
  return null;
}

export function dayVerseLines() {
  return null; // v3.0.10: the 23:1 card is removed
}

export function highestKind(kinds = []) {
  const set = new Set(Array.isArray(kinds) ? kinds : [kinds]);
  return PHRASE_RANK.find(key => set.has(key)) || null;
}

export const REWARD_SECONDS_DEFAULT = 8;
export const VERSE_SECONDS_DEFAULT = 12;
export const REWARD_SECONDS_MIN = 1;
export const REWARD_SECONDS_MAX = 120;

export function rewardSeconds(pace = {}) {
  const value = pace && typeof pace === 'object' ? pace.voluntary : pace;
  const n = Math.floor(Number(value));
  return n >= REWARD_SECONDS_MIN && n <= REWARD_SECONDS_MAX ? n : REWARD_SECONDS_DEFAULT;
}

export function verseSeconds(pace = {}) {
  const value = pace && typeof pace === 'object' ? pace.verse : pace;
  const n = Math.floor(Number(value));
  return n >= REWARD_SECONDS_MIN && n <= REWARD_SECONDS_MAX ? n : VERSE_SECONDS_DEFAULT;
}

export function forEachRewardLine(lang, fn) {
  return forEachDictionaryLine('reward', lang === 'bn' ? 'bn' : 'en', fn);
}

export { REWARD_COUNT };
