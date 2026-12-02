import { advance, answer, createRound, readProgress, recordClear, sentenceFor, stages } from './game.mjs';

const app = document.querySelector('#app');
const player = new Audio();
let round;
let storage;
try {
  storage = window.localStorage;
} catch {
  // Private or restricted browsers can deny the storage getter.
}

function show(template, focus = true) {
  app.replaceChildren(document.getElementById(template).content.cloneNode(true));
  if (focus) app.querySelector('h1').focus();
}

function home(focus = true) {
  player.pause();
  show('home', focus);
  const grid = app.querySelector('.stage-grid');
  const template = document.querySelector('#stage-card');
  for (const stage of stages) {
    const card = template.content.cloneNode(true);
    card.querySelector('.stage-icon').textContent = stage.icon;
    card.querySelector('h3').textContent = stage.name;
    card.querySelector('.example').textContent = sentenceFor(stage, stage.items[0]);
    const { clears, best } = readProgress(storage, stage);
    card.querySelector('.record').textContent = clears
      ? `クリア ${clears} 回 ・ 一回で正解 ${best} / 5 問`
      : 'まだクリアしていません';
    const button = card.querySelector('button');
    button.textContent = 'あそぶ';
    button.setAttribute('aria-label', `${stage.name}であそぶ`);
    button.onclick = () => start(stage);
    grid.append(card);
  }
  app.querySelector('.start').onclick = () => start(stages[0]);
}

function start(stage) {
  round = createRound(Math.random, stage);
  play();
}

function play() {
  player.pause();
  show('play', false);
  const { stage } = round;
  const { target, order, translation, options } = round.questions[round.index];
  const total = round.questions.length;
  const position = `${round.index + 1} / ${total} 問`;
  const stars = app.querySelector('.star-count');
  const meter = app.querySelector('progress');
  const transcript = app.querySelector('#order-text');
  const transcriptButton = app.querySelector('.transcript-button');
  const feedback = app.querySelector('.feedback');
  const choices = app.querySelector('.choices');
  const next = app.querySelector('.next');
  const heading = app.querySelector('h1');

  function updateProgress() {
    stars.textContent = `★ ${round.stars} / ${total}`;
    stars.setAttribute('aria-label', `星 ${total} 個中 ${round.stars} 個`);
    meter.value = round.stars;
  }

  function toggleTranscript(visible) {
    transcript.hidden = !visible;
    transcriptButton.setAttribute('aria-expanded', String(visible));
    transcriptButton.textContent = visible ? '英文をかくす' : '英文を見る';
  }

  updateProgress();
  app.querySelector('.stage-label').textContent = stage.name;
  app.querySelector('.prompt-label').textContent = stage.label;
  app.querySelector('.listen-label').textContent = stage.listen;
  heading.textContent = stage.prompt;
  app.querySelector('.question-number').textContent = position;
  meter.setAttribute('aria-label', '正解した問題');
  transcript.textContent = order;
  transcriptButton.onclick = () => toggleTranscript(transcript.hidden);
  app.querySelector('.back').onclick = () => home();
  function playAudio(rate) {
    const source = new URL(`./audio/${target.id}.mp3`, import.meta.url).href;
    if (player.src !== source) player.src = source;
    player.currentTime = 0;
    player.playbackRate = rate;
    player.play().catch(error => {
      if (error.name === 'AbortError' || !feedback.isConnected) return;
      toggleTranscript(true);
      if (!round.solved && !round.missed) feedback.textContent = '音が出ないときは、英文を読んでえらぼう。';
    });
  }
  app.querySelector('.listen').onclick = () => playAudio(1);
  app.querySelector('.listen-slow').onclick = () => playAudio(0.75);

  for (const option of options) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'fruit';
    choice.textContent = option.icon;
    choice.setAttribute('aria-label', option.japanese);
    choice.onclick = () => {
      if (choice.getAttribute('aria-disabled') === 'true') return;
      const outcome = answer(round, option.id);
      if (outcome === 'ignored') return;
      player.pause();
      toggleTranscript(true);
      if (outcome === 'retry') {
        choice.classList.add('tried');
        choice.setAttribute('aria-disabled', 'true');
        feedback.className = 'feedback retry';
        feedback.textContent = `ヒント。「${translation}」もう一度えらぼう！`;
        return;
      }
      updateProgress();
      choice.classList.add('chosen');
      for (const button of choices.children) button.disabled = true;
      feedback.className = 'feedback correct';
      feedback.textContent = `正解！「${translation}」 星を1つゲット！`;
      next.hidden = false;
      next.focus();
    };
    choices.append(choice);
  }
  next.textContent = round.index + 1 === total ? 'けっかを見る' : 'つぎの問題';
  next.onclick = () => {
    if (!advance(round)) return;
    if (round.index === total) result();
    else play();
  };
  heading.focus();
}

function result() {
  player.pause();
  const { stage } = round;
  const progress = recordClear(storage, round.firstTry, stage);
  show('result');
  app.querySelector('.stage-label').textContent = stage.name;
  app.querySelector('.result-score').textContent = `★ ${round.stars}`;
  app.querySelector('.result-first').textContent = `${round.firstTry} / ${round.questions.length} 問`;
  app.querySelector('.result-record').textContent = progress
    ? `一回で正解した最高記録は ${progress.best} 問！`
    : 'このブラウザーでは記録を保存できませんでした。';
  app.querySelector('.start').onclick = () => start(stage);
  app.querySelector('.back').onclick = () => home();
}

home(false);
