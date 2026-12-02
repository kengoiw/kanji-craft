import { setupCanvas } from '../canvas.js';
import { addSpeech, button, element, ranks, ruby } from './elements.js';

const titles = { craft: '漢字をつくろう', read: '読み方をえらぼう',
  fill: '□に入る漢字は？', write: '思い出して書こう' };

export function showQuestion(panel, entry, type, question, submit, advance) {
  const { word, masked, options } = question;
  const title = type === 'craft' && !entry.craftable ? '新しい漢字を見つけよう' : titles[type];
  panel.append(element('h1', title));
  const body = element('div');
  const feedback = element('div', '', 'feedback');
  const message = element('p');
  message.setAttribute('role', 'status');
  feedback.append(message);
  panel.append(body, feedback);

  function finish(ok, craftMistakes = 0) {
    const state = submit(ok, craftMistakes);
    if (!state) return;
    for (const control of body.querySelectorAll('button')) control.disabled = true;
    body.querySelector('canvas')?.setAttribute('inert', '');
    message.textContent = ok ? `できた！ ${ranks[state.rank]}のブロック` : 'おしい！ また明日やってみよう。';
    if (type === 'craft') {
      const card = element('div', '', 'note complete');
      card.append(element('strong', entry.kanji, 'kanji large'),
        element('p', [...entry.on, ...entry.kun].join('・')),
        element('p', entry.radicalNote), element('p', entry.hint));
      const words = element('p');
      words.append(...entry.words.flatMap((item, i) => i ? ['　', ruby(item)] : [ruby(item)]));
      card.append(words, element('p', entry.example));
      addSpeech(card, word.r);
      feedback.append(card);
    } else if (!ok) {
      const answer = element('p', '', 'note');
      answer.append('答えは ', ruby(word));
      feedback.append(answer);
    }
    const next = button('次へ', advance, 'primary');
    feedback.append(next);
    next.focus();
  }

  if (type === 'craft' && !entry.craftable) {
    const card = element('p', '', 'kanji large');
    card.append(ruby(word));
    body.append(card, element('p', entry.example));
    addSpeech(body, word.r);
    body.append(button('見つけた！', () => finish(true), 'primary'));
    return;
  }

  if (type === 'read') {
    body.append(element('p', word.w, 'kanji large'));
    // Read the instruction aloud while keeping the quiz answer hidden.
    addSpeech(body, 'この言葉の読み方をえらぼう。');
  } else {
    const prompt = element('p', '', 'prompt');
    prompt.append(ruby({ w: masked, r: word.r }));
    body.append(prompt);
    addSpeech(body, word.r);
  }

  if (type === 'craft') {
    const slots = element('div', '', 'slots');
    const choices = element('div', '', 'choices');
    const picked = [];
    let mistakes = 0;
    const check = button('組み立てる', () => {
      const correct = entry.parts.every((part, i) => part === options[picked[i]]);
      if (correct) return finish(true, mistakes);
      mistakes++;
      picked.length = 0;
      message.textContent = mistakes >= 3 ? '光っている部品を使ってみよう。' : 'おしい！ もう一度組み立てよう。';
      render();
      choices.querySelector('button')?.focus();
    }, 'primary');
    body.append(slots, choices, element('div', '', 'actions'));
    body.lastChild.append(check);

    function render() {
      slots.replaceChildren(...entry.parts.map((_, i) => {
        const selected = picked[i];
        const cell = button(options[selected] ?? '□', () => {
          picked.splice(i, 1);
          render();
          choices.querySelectorAll('button')[selected].focus();
        }, 'kanji');
        cell.disabled = selected === undefined;
        cell.setAttribute('aria-label', selected === undefined ? '空きマス' : `${options[selected]}をもどす`);
        return cell;
      }));
      choices.replaceChildren(...options.map((part, index) => {
        const choice = button(part, () => {
          picked.push(index);
          render();
          const next = choices.querySelector('button:not(:disabled)');
          (next ?? check).focus();
        }, 'kanji');
        choice.disabled = picked.includes(index) || picked.length === entry.parts.length;
        choice.classList.toggle('glow', mistakes >= 3 && entry.parts.includes(part));
        return choice;
      }));
      check.disabled = picked.length !== entry.parts.length;
    }
    render();
    return;
  }

  if (type === 'write') {
    const canvas = element('canvas');
    canvas.width = canvas.height = 300;
    canvas.setAttribute('aria-label', '指やペンで漢字を書く場所');
    const actions = element('div', '', 'actions');
    const reveal = button('答えを見る', () => {
      body.classList.add('complete');
      const answer = element('p', entry.kanji, 'kanji large');
      answer.setAttribute('aria-label', `答えは ${entry.kanji}`);
      const yes = button('書けた！', () => finish(true), 'primary');
      const no = button('まだかも', () => finish(false));
      canvas.setAttribute('inert', '');
      actions.replaceChildren(yes, no);
      body.append(answer);
      yes.focus();
    }, 'primary');
    const clear = setupCanvas(canvas, hasInk => { clearButton.disabled = !hasInk; });
    const clearButton = button('消す', clear);
    clearButton.disabled = true;
    actions.append(clearButton, reveal);
    body.append(element('p', '□に入る漢字を、下の白いところに書こう。'), canvas, actions);
    return;
  }

  const answer = type === 'read' ? word.r : entry.kanji;
  const choices = element('div', '', 'choices');
  choices.append(...options.map(option => button(option, () => finish(option === answer), type === 'fill' ? 'kanji' : '')));
  body.append(choices);
}