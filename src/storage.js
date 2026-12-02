const debug = new URLSearchParams(location.search).get('debug') === '1';
const key = debug ? 'kanjiCraft.debug.v1' : 'kanjiCraft.v1';

export function loadRecord() {
  const fresh = { version: 1, progress: {}, weeklyIds: [], playDays: [],
    settings: { sound: true, furigana: true, fontScale: 1 } };
  const raw = localStorage.getItem(key);
  if (!raw) return fresh;
  const saved = JSON.parse(raw);
  if (saved?.version !== 1) throw new Error('記録の形式を読みこめません。');
  return { ...fresh, ...saved, settings: { ...fresh.settings, ...saved.settings } };
}

export function saveAnswer(record, id, state, today) {
  // Merge against the latest record so another tab's work on other kanji is retained.
  const latest = loadRecord();
  if (JSON.stringify(latest.progress[id]) !== JSON.stringify(record.progress[id])) return null;
  const next = { ...latest, progress: { ...latest.progress, [id]: state },
    playDays: [...new Set([...latest.playDays, today])].sort() };
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}
