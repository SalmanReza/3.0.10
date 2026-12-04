/* v3.0.10 dictionary: 3,700 unique progress lines and 3,700 unique reward lines
   in English and in Bangla. Selection is deterministic and avoids repeats
   within a day and, as far as the bank allows, across the year. */
import progressEn from './progress-en.js';
import progressBn from './progress-bn.js';
import rewardEn from './reward-en.js';
import rewardBn from './reward-bn.js';

export const PROGRESS_COUNT = 3700;
export const REWARD_COUNT = 3700;

const BANKS = {
  progress: { en: progressEn.lines, bn: progressBn.lines },
  reward: { en: rewardEn.lines, bn: rewardBn.lines }
};

export function bank(kind, lang) {
  return BANKS[kind][lang === 'bn' ? 'bn' : 'en'];
}

export function linesInCategory(kind, lang, cat) {
  return bank(kind, lang).filter(row => row.cat === cat);
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Pick a line from a category, skipping banned ids (same-day / recent). */
export function pickLine(kind, lang, cat, seed, banned = [], prayer = '') {
  const all = bank(kind, lang);
  let pool = all.filter(row => row.cat === cat);
  if (prayer) {
    const narrowed = pool.filter(row => !row.prayer || row.prayer === prayer || row.prayer === 'all');
    if (narrowed.length) pool = narrowed;
  }
  if (!pool.length) pool = all;
  const open = pool.filter(row => !banned.includes(lineId(kind, lang, row.id)));
  const use = open.length ? open : pool;
  const i = Math.floor(hash(String(seed)) * use.length) % use.length;
  const row = use[i];
  return { id: lineId(kind, lang, row.id), text: row.text, cat: row.cat, prayer: row.prayer || '', rawId: row.id };
}

export function lineId(kind, lang, id) {
  return `${kind}:${lang}:${id}`;
}

export function forEachDictionaryLine(kind, lang, fn) {
  let n = 0;
  for (const row of bank(kind, lang)) {
    n++;
    if (fn) fn({ ...row, kind, lang });
  }
  return n;
}

export function assertUniqueBanks() {
  const report = {};
  for (const kind of ['progress', 'reward']) {
    report[kind] = {};
    for (const lang of ['en', 'bn']) {
      const rows = bank(kind, lang);
      const texts = rows.map(r => r.text);
      report[kind][lang] = { count: rows.length, unique: new Set(texts).size };
    }
  }
  return report;
}
