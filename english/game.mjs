export const stages = [
  {
    name: 'フルーツ屋さん', icon: '🍎', prefix: 'I want', suffix: 'がほしいです。',
    prompt: 'どのフルーツかな？', listen: '注文を聞く', label: 'お客さんの注文',
    progressKey: 'englishQuest.fruitMarket.v1',
    items: [
      { id: 'apple', icon: '🍎', japanese: 'りんご', phrase: 'an apple' },
      { id: 'banana', icon: '🍌', japanese: 'バナナ', phrase: 'a banana' },
      { id: 'orange', icon: '🍊', japanese: 'オレンジ', phrase: 'an orange' },
      { id: 'strawberry', icon: '🍓', japanese: 'いちご', phrase: 'a strawberry' },
      { id: 'pineapple', icon: '🍍', japanese: 'パイナップル', phrase: 'a pineapple' },
      { id: 'peach', icon: '🍑', japanese: 'もも', phrase: 'a peach' },
      { id: 'pear', icon: '🍐', japanese: '洋なし', phrase: 'a pear' },
      { id: 'lemon', icon: '🍋', japanese: 'レモン', phrase: 'a lemon' },
    ],
  },
  {
    name: '学校の持ちもの', icon: '🎒', prefix: 'I have', suffix: 'を持っています。',
    prompt: '何を持っているかな？', listen: '英文を聞く', label: '友だちの持ちもの',
    progressKey: 'englishQuest.school.v1',
    items: [
      { id: 'pencil', icon: '✏️', japanese: 'えんぴつ', phrase: 'a pencil' },
      { id: 'ruler', icon: '📏', japanese: 'ものさし', phrase: 'a ruler' },
      { id: 'backpack', icon: '🎒', japanese: 'リュックサック', phrase: 'a backpack' },
      { id: 'scissors', icon: '✂️', japanese: 'はさみ', phrase: 'some scissors' },
      { id: 'clock', icon: '⏰', japanese: '時計', phrase: 'a clock' },
      { id: 'paintbrush', icon: '🖌️', japanese: '絵筆', phrase: 'a paintbrush' },
      { id: 'notebook', icon: '📓', japanese: 'ノート', phrase: 'a notebook' },
      { id: 'book', icon: '📕', japanese: '本', phrase: 'a book' },
    ],
  },
  {
    name: 'スポーツ広場', icon: '⚽', prefix: 'I like', suffix: 'が好きです。',
    prompt: 'どのスポーツが好きかな？', listen: '英文を聞く', label: '友だちの好きなスポーツ',
    progressKey: 'englishQuest.sports.v1',
    items: [
      { id: 'soccer', icon: '⚽', japanese: 'サッカー', phrase: 'soccer' },
      { id: 'basketball', icon: '🏀', japanese: 'バスケットボール', phrase: 'basketball' },
      { id: 'baseball', icon: '⚾', japanese: '野球', phrase: 'baseball' },
      { id: 'tennis', icon: '🎾', japanese: 'テニス', phrase: 'tennis' },
      { id: 'volleyball', icon: '🏐', japanese: 'バレーボール', phrase: 'volleyball' },
      { id: 'swimming', icon: '🏊', japanese: '水泳', phrase: 'swimming' },
      { id: 'table-tennis', icon: '🏓', japanese: '卓球', phrase: 'table tennis' },
      { id: 'badminton', icon: '🏸', japanese: 'バドミントン', phrase: 'badminton' },
    ],
  },
];

export function sentenceFor(stage, item) {
  return `${stage.prefix} ${item.phrase}.`;
}

function shuffled(items, random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function createRound(random = Math.random, stage = stages[0]) {
  const questions = shuffled(stage.items, random).slice(0, 5).map(target => {
    const distractors = shuffled(stage.items.filter(option => option !== target), random).slice(0, 3);
    return {
      target, order: sentenceFor(stage, target), translation: target.japanese + stage.suffix,
      options: shuffled([target, ...distractors], random),
    };
  });
  return { stage, questions, index: 0, stars: 0, firstTry: 0, solved: false, missed: false };
}

export function answer(round, id) {
  const question = round.questions[round.index];
  if (round.solved || !question || !question.options.some(option => option.id === id)) return 'ignored';
  if (id !== question.target.id) {
    round.missed = true;
    return 'retry';
  }
  round.solved = true;
  round.stars++;
  if (!round.missed) round.firstTry++;
  return 'correct';
}

export function advance(round) {
  if (!round.solved) return false;
  round.index++;
  round.solved = false;
  round.missed = false;
  return true;
}

export function readProgress(storage, stage = stages[0]) {
  try {
    const progress = JSON.parse(storage.getItem(stage.progressKey));
    if (Number.isSafeInteger(progress?.clears) && progress.clears >= 0 &&
        Number.isInteger(progress.best) && progress.best >= 0 && progress.best <= 5) return progress;
  } catch {
    // The game is playable without browser storage.
  }
  return { clears: 0, best: 0 };
}

export function recordClear(storage, score, stage = stages[0]) {
  const previous = readProgress(storage, stage);
  const progress = { clears: previous.clears + 1, best: Math.max(previous.best, score) };
  try {
    storage.setItem(stage.progressKey, JSON.stringify(progress));
    return progress;
  } catch {
    return null;
  }
}
