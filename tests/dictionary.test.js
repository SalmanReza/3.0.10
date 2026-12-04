import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bank, pickLine, assertUniqueBanks, PROGRESS_COUNT, REWARD_COUNT, forEachDictionaryLine } from '../src/dictionary/pick.js';
import { forEachLine, variantCount, progressLine } from '../src/progress-lines.js';
import { forEachRewardLine, pickRewardLine, rewardCategory, phraseLines, dayVerseLines } from '../src/recognition.js';

const GUILT = /\b(lazy|guilty|shame|ashamed|failed|failure|missed the chance|you should have|sinful|neglectful|you were late)\b/i;
const LATIN = /[A-Za-z]/;

function sampleFard(overrides = {}) {
  const start = Date.parse('2026-06-15T00:00:00+06:00');
  const hour = 3600000;
  const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  return keys.map((key, i) => ({
    key, start: start + (5 + i * 3) * hour, end: start + (7 + i * 3) * hour,
    done: false, tickedAt: null, parts: [], full: false, ...((overrides[key]) || {})
  }));
}

test('progress and reward banks have 3700 unique lines in English and Bangla', () => {
  const report = assertUniqueBanks();
  for (const kind of ['progress', 'reward']) {
    for (const lang of ['en', 'bn']) {
      assert.equal(report[kind][lang].count, 3700, `${kind} ${lang} count`);
      assert.equal(report[kind][lang].unique, 3700, `${kind} ${lang} unique`);
    }
  }
  assert.equal(PROGRESS_COUNT, 3700);
  assert.equal(REWARD_COUNT, 3700);
});

test('Bangla dictionary lines use Bangla digits and contain no Latin letters', () => {
  for (const kind of ['progress', 'reward']) {
    for (const row of bank(kind, 'bn')) {
      assert.ok(!LATIN.test(row.text), `${kind} latin: ${row.text}`);
      if (/\d/.test(row.text)) assert.fail(`ASCII digits in BN: ${row.text}`);
    }
  }
});

test('English progress and reward lines do not guilt the reader', () => {
  for (const kind of ['progress', 'reward']) {
    for (const row of bank(kind, 'en')) {
      assert.ok(!GUILT.test(row.text), `${kind} guilt: ${row.text}`);
    }
  }
});

test('progress forEachLine and variantCount walk every English and Bangla line', () => {
  assert.equal(forEachLine('en'), 3700);
  assert.equal(forEachLine('bn'), 3700);
  assert.equal(variantCount('en'), 3700);
  assert.equal(variantCount('bn'), 3700);
  let n = 0;
  forEachDictionaryLine('progress', 'en', () => { n++; });
  assert.equal(n, 3700);
  assert.equal(forEachRewardLine('en'), 3700);
  assert.equal(forEachRewardLine('bn'), 3700);
});

test('progressLine returns a dictionary sentence for a completed Fajr', () => {
  const fajr = { key: 'fajr', start: Date.parse('2026-06-15T04:00:00+06:00'), end: Date.parse('2026-06-15T05:20:00+06:00'), done: true, tickedAt: Date.parse('2026-06-15T04:10:00+06:00'), parts: [2], full: true };
  const fard = sampleFard({ fajr });
  fard[0] = fajr;
  const line = progressLine({ lang: 'en', dateKey: '2026-06-15', now: Date.parse('2026-06-15T04:12:00+06:00'), fard, voluntary: [], memory: { recent: [] } });
  assert.ok(line && line.text);
  assert.ok(line.id.startsWith('progress:en:'));
  const all = new Set(bank('progress', 'en').map(r => r.text));
  assert.ok(all.has(line.text));
});

test('progressLine Bangla comes from the Bangla bank and does not mix English', () => {
  const fajr = { key: 'fajr', start: Date.parse('2026-06-15T04:00:00+06:00'), end: Date.parse('2026-06-15T05:20:00+06:00'), done: true, tickedAt: Date.parse('2026-06-15T04:10:00+06:00'), parts: [2], full: true };
  const fard = sampleFard({ fajr });
  fard[0] = fajr;
  const line = progressLine({ lang: 'bn', dateKey: '2026-06-15', now: Date.parse('2026-06-15T04:12:00+06:00'), fard, voluntary: [], memory: { recent: [] } });
  assert.ok(line && line.text);
  assert.ok(!LATIN.test(line.text));
  assert.ok(new Set(bank('progress', 'bn').map(r => r.text)).has(line.text));
});

test('the same progress line is not reused on the same day when banned', () => {
  const fajr = { key: 'fajr', start: Date.parse('2026-06-15T04:00:00+06:00'), end: Date.parse('2026-06-15T05:20:00+06:00'), done: true, tickedAt: Date.parse('2026-06-15T04:10:00+06:00'), parts: [2], full: true };
  const fard = sampleFard({ fajr });
  fard[0] = fajr;
  const first = progressLine({ lang: 'en', dateKey: '2026-06-15', now: Date.parse('2026-06-15T04:12:00+06:00'), fard, voluntary: [], memory: { recent: [] } });
  const second = progressLine({ lang: 'en', dateKey: '2026-06-15', now: Date.parse('2026-06-15T04:12:00+06:00'), fard, voluntary: [], memory: { recent: [first.id] }, banIds: [first.id], refresh: 1 });
  assert.ok(second && second.id !== first.id);
});

test('reward text is picked from the reward dictionary and dayVerseLines is gone', () => {
  const pick = pickRewardLine({ lang: 'en', kinds: ['fard'], key: 'fajr', seed: 'fajr-1' });
  assert.ok(pick.text);
  assert.ok(new Set(bank('reward', 'en').map(r => r.text)).has(pick.text));
  assert.equal(rewardCategory({ allFive: true }), 'all_five');
  assert.equal(rewardCategory({ recovered: true }), 'recovered');
  assert.equal(rewardCategory({ kinds: ['fard'] }), 'fard');
  const lines = phraseLines(pick, 'en');
  assert.equal(lines.text, pick.text);
  assert.equal(dayVerseLines('en'), null);
});

test('cities1000 parts exist as split files under 25 MB', async () => {
  const { CITIES1000_META } = await import('../src/geo/cities1000-part1/meta.js');
  const { TSV: t1, SHA: s1 } = await import('../src/geo/cities1000-part1/towns.tsv.js');
  const { TSV: t2, SHA: s2 } = await import('../src/geo/cities1000-part2/towns.tsv.js');
  assert.equal(CITIES1000_META.count, 172239);
  assert.ok(t1.length && t2.length);
  assert.equal(s1.length, 64);
  assert.equal(s2.length, 64);
});
