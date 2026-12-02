import { advance, answer, challengeQuestions, createRound, readProgress, recordClear, sentenceFor, stages } from './game.mjs?v=2';

const app = document.querySelector('#app');
const player = new Audio();
let round;
let difficulty = 'challenge';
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
  for (const input of app.querySelectorAll('input[name="difficulty"]')) {
    input.checked = input.value === difficulty;
    input.onchange = () => {
      difficulty = input.value;
      renderStageCards();
    };
  }
  renderStageCards();
  app.querySelector('.start').onclick = () => start(stages[0]);
}

function renderStageCards() {
  const grid = app.querySelector('.stage-grid');
  grid.replaceChildren();
  const template = document.querySelector('#stage-card');
  for (const stage of stages) {
    const card = template.content.cloneNode(true);
    card.querySelector('.stage-icon').textContent = stage.icon;
    card.querySelector('h3').textContent = stage.name;
    card.querySelector('.example').textContent = difficulty === 'challenge'
      ? challengeQuestions(stage)[0].order : sentenceFor(stage, stage.items[0]);
    const { clears, best } = readProgress(storage, stage, difficulty);
    card.querySelector('.record').textContent = clears
      ? `クリア ${clears} 回 ・ 一回で正解 ${best} / 5 問`
      : 'まだクリアしていません';
    const button = card.querySelector('button');
    button.textContent = 'あそぶ';
    button.setAttribute('aria-label', `${stage.name}であそぶ`);
    button.onclick = () => start(stage);
    grid.append(card);
  }
}

function start(stage) {
  round = createRound(Math.random, stage, difficulty);
  play();
}

function play() {
  player.pause();
  show('play', false);
  const { stage } = round;
  const { audioId, order, translation, options } = round.questions[round.index];
  const challenge = round.difficulty === 'challenge';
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
  const selection = new Set();
  const controls = app.querySelector('.selection-controls');
  const count = app.querySelector('.selection-count');
  const check = app.querySelector('.check-selection');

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
  heading.textContent = challenge ? '合う絵を2つえらぼう' : stage.prompt;
  choices.classList.toggle('challenge-choices', challenge);
  app.querySelector('.question-number').textContent = position;
  meter.setAttribute('aria-label', '正解した問題');
  transcript.textContent = order;
  transcriptButton.onclick = () => toggleTranscript(transcript.hidden);
  app.querySelector('.back').onclick = () => home();
  function playAudio(rate) {
    const source = new URL(`./audio/${audioId}.mp3`, import.meta.url).href;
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

  function updateSelection() {
    count.textContent = `えらんだ絵 ${selection.size} / 2`;
    check.disabled = selection.size !== 2;
    for (const button of choices.children) {
      button.setAttribute('aria-pressed', String(selection.has(button.value)));
    }
  }

  function submit(selectionToCheck, choice) {
    const outcome = answer(round, selectionToCheck);
    if (outcome === 'ignored') return;
    player.pause();

    if (outcome === 'retry') {
      feedback.className = 'feedback retry';
      if (challenge) {
        feedback.textContent = 'もう一度聞いてみよう。and は「〜と〜」という意味だよ。';
        selection.clear();
        updateSelection();
        choices.firstElementChild.focus();
      } else {
        toggleTranscript(true);
        choice.classList.add('tried');
        choice.setAttribute('aria-disabled', 'true');
        feedback.textContent = `ヒント。「${translation}」もう一度えらぼう！`;
      }
      return;
    }

    toggleTranscript(true);
    updateProgress();
    if (choice) choice.classList.add('chosen');
    for (const button of choices.children) button.disabled = true;
    controls.hidden = true;
    feedback.className = 'feedback correct';
    feedback.textContent = `正解！「${translation}」 星を1つゲット！`;
    next.hidden = false;
    next.focus();
  }

  for (const option of options) {
    const choice = document.createElement('button');
    choice.type = 'button';
    choice.className = 'fruit';
    choice.textContent = option.icon;
    choice.value = option.id;
    choice.setAttribute('aria-label', option.japanese);
    choice.onclick = () => {
      if (choice.getAttribute('aria-disabled') === 'true') return;
      if (!challenge) {
        submit(option.id, choice);
        return;
      }
      if (selection.has(option.id)) selection.delete(option.id);
      else if (selection.size < 2) selection.add(option.id);
      else return;
      updateSelection();
    };
    choices.append(choice);
  }
  if (challenge) {
    controls.hidden = false;
    updateSelection();
    check.onclick = () => submit([...selection]);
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
  const progress = recordClear(storage, round.firstTry, stage, round.difficulty);
  show('result');
  app.querySelector('.stage-label').textContent = stage.name + (round.difficulty === 'challenge' ? ' ・ チャレンジ' : ' ・ 基本');
  app.querySelector('.result-score').textContent = `★ ${round.stars}`;
  app.querySelector('.result-first').textContent = `${round.firstTry} / ${round.questions.length} 問`;
  app.querySelector('.result-record').textContent = progress
    ? `一回で正解した最高記録は ${progress.best} 問！`
    : 'このブラウザーでは記録を保存できませんでした。';
  app.querySelector('.start').onclick = () => start(stage);
  app.querySelector('.back').onclick = () => home();
}

home(false);
