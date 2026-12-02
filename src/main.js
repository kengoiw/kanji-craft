import { addDays, localDate, nextState } from './srs.js';
import { buildSession } from './session.js';
import { makeQuestion, validateKanji } from './questions.js';
import { loadRecord, saveAnswer } from './storage.js';
import { button, element, materials, ranks } from './ui/elements.js';
import { showQuestion } from './ui/play.js';

const app = document.querySelector('#app');
const debug = new URLSearchParams(location.search).get('debug') === '1';
let offset = 0;
let data;
let record;
let session;

function today() {
  return addDays(localDate(), offset);
}

function screen(panel) {
  app.replaceChildren(panel);
  const heading = panel.querySelector('h1');
  heading.tabIndex = -1;
  heading.focus();
}

function home() {
  try {
    record = loadRecord();
  } catch {
    errorScreen('学習の記録を読みこめませんでした。');
    return;
  }
  const plan = buildSession(data, record.progress, record.weeklyIds, today(), Math.random);
  const panel = element('section', '', 'panel home');
  const details = element('div');
  details.append(element('h1', 'お城の広場'));
  details.append(element('p', plan.items.length ? `今日のクエストは ${plan.items.length} 問。` : '今日はおしまい。また明日！'));
  if (plan.remainingReviews) details.append(element('p', `修理クエスト　あと ${plan.remainingReviews} 問`));
  const total = data.reduce((sum, { id }) => sum + (record.progress[id]?.rank ?? 0), 0);
  const percent = Math.round(100 * total / (data.length * 4));
  const meter = element('progress');
  meter.max = 100;
  meter.value = percent;
  meter.setAttribute('aria-label', 'お城の完成度');
  details.append(element('p', `お城の完成度　${percent}%`, 'progress-label'), meter);
  const actions = element('div', '', 'actions');
  if (plan.items.length) {
    actions.append(button('冒険に出る', () => {
      session = { items: plan.items, index: 0, upgraded: [], day: today() };
      play();
    }, 'primary'));
  }
  if (debug) {
    details.append(element('p', `動作テストの日付　${today()}`, 'progress-label'));
    actions.append(button('日付を＋1日', () => { offset++; home(); }));
  }
  details.append(actions);
  const field = element('div', '', 'castle-field');
  field.setAttribute('aria-hidden', 'true');
  const castle = element('div', '', 'castle');
  castle.append(element('div', '', 'tower'), element('div', '', 'keep'), element('div', '', 'tower'));
  field.append(castle);
  panel.append(details, field);
  screen(panel);
}

function play() {
  const item = session.items[session.index];
  const entry = data.find(({ id }) => id === item.id);
  const panel = element('section', '', 'panel');
  const top = element('div', '', 'topline');
  top.append(element('strong', `${session.index + 1} / ${session.items.length}`), button('広場へ', home));
  panel.append(top);
  let answered = false;

  function submit(ok, craftMistakes) {
    if (answered) return null;
    const before = record.progress[entry.id];
    const updated = nextState(before, { type: item.type, ok }, session.day);
    if (craftMistakes) updated.wrongCount += craftMistakes;
    try {
      const next = saveAnswer(record, entry.id, updated, session.day);
      if (!next) {
        errorScreen('ほかの画面でこの漢字の記録が変わりました。');
        return null;
      }
      record = next;
    } catch {
      errorScreen('記録を保存できませんでした。ブラウザーの保存設定をたしかめてね。');
      return null;
    }
    answered = true;
    if (updated.rank > (before?.rank ?? 0)) session.upgraded.push({ entry, rank: updated.rank });
    return updated;
  }

  function advance() {
    session.index++;
    if (session.index === session.items.length) result();
    else play();
  }

  showQuestion(panel, entry, item.type, makeQuestion(entry, item.type, data), submit, advance);
  screen(panel);
}

function result() {
  const panel = element('section', '', 'panel');
  panel.append(element('h1', '冒険おつかれさま！'),
    element('p', `${session.items.length} 問にチャレンジしたね。`));
  if (session.upgraded.length) {
    panel.append(element('h2', 'パワーアップしたブロック'));
    const blocks = element('div', '', 'blocks');
    for (const { entry, rank } of session.upgraded) {
      const block = element('div', '', `block ${materials[rank]}`);
      block.append(element('strong', entry.kanji, 'kanji large'), element('span', ranks[rank]));
      blocks.append(block);
    }
    panel.append(blocks);
  }
  const actions = element('div', '', 'actions');
  actions.append(button('広場にもどる', home, 'primary'));
  panel.append(actions);
  screen(panel);
}

function errorScreen(message) {
  const panel = element('section', '', 'panel');
  panel.append(element('h1', message), button('もう一度開く', () => location.reload(), 'primary'));
  screen(panel);
}

async function start() {
  try {
    const response = await fetch(new URL('../data/kanji.json', import.meta.url));
    if (!response.ok) throw new Error('Unable to load kanji data');
    data = await response.json();
    if (!data?.length || validateKanji(data).length) throw new Error('Invalid kanji data');
    home();
  } catch {
    errorScreen('漢字を読みこめませんでした。');
  }
}

start();