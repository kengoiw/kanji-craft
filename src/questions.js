export function validateKanji(data) {
  if (!Array.isArray(data)) return ['漢字データの形を見直してください。'];
  const ids = new Set();
  return data.flatMap((entry, i) => {
    const prefix = `${i + 1}行目`;
    const stringList = value => Array.isArray(value) && value.every(item => typeof item === 'string' && item.trim());
    if (!entry || typeof entry.id !== 'string' || !entry.id || ids.has(entry.id) ||
        !Number.isInteger(entry.order) || typeof entry.kanji !== 'string' || [...entry.kanji].length !== 1 ||
        !['on', 'kun', 'parts'].every(key => stringList(entry[key])) ||
        !['radicalNote', 'hint', 'example'].every(key => typeof entry[key] === 'string') ||
        typeof entry.craftable !== 'boolean' || (entry.craftable && !entry.parts.length) ||
        (entry.similar !== undefined && !stringList(entry.similar))) return [`${prefix}の漢字データを見直してください。`];
    ids.add(entry.id);
    if (!Array.isArray(entry.words) || entry.words.length < 2 || entry.words.length > 4 ||
        !entry.words.every(word => typeof word?.w === 'string' && word.w.includes(entry.kanji) &&
          typeof word.r === 'string' && word.r.trim())) return [`${prefix}の熟語と読みを見直してください。`];
    return [];
  });
}

function shuffled(values, random) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makeQuestion(entry, type, data, random = Math.random) {
  const word = entry.words[Math.floor(random() * entry.words.length)];
  const masked = word.w.split(entry.kanji).join('□');
  const others = data.filter(item => item.id !== entry.id);
  if (type === 'write' || (type === 'craft' && !entry.craftable)) return { word, masked };

  let correct;
  let pool;
  let count = 3;
  if (type === 'craft') {
    correct = entry.parts;
    count = 4;
    pool = others.flatMap(item => item.parts);
  } else if (type === 'read') {
    correct = [word.r];
    pool = others.flatMap(item => item.words.map(candidate => candidate.r));
  } else {
    correct = [entry.kanji];
    const sameRadical = others.filter(item => item.parts[0] === entry.parts[0]);
    pool = [...(entry.similar ?? []), ...shuffled(sameRadical, random).map(item => item.kanji),
      ...shuffled(others, random).map(item => item.kanji)];
  }
  if (type !== 'fill') pool = shuffled(pool, random);
  const distractors = [...new Set(pool)].filter(value => !correct.includes(value)).slice(0, count);
  return { word, masked, options: shuffled([...correct, ...distractors], random) };
}