import assert from 'node:assert/strict';
import test from 'node:test';

import * as game from './game.mjs';

test('a round has five different orders with four unique choices each', () => {
  for (const random of [() => 0, () => 0.99, Math.random]) {
    const round = game.createRound(random);
    assert.equal(round.questions.length, 5);
    assert.equal(new Set(round.questions.map(question => question.targets[0].id)).size, 5);
    for (const { targets: [target], options, order } of round.questions) {
      assert.equal(options.length, 4);
      assert.equal(new Set(options.map(option => option.id)).size, 4);
      assert.ok(options.includes(target));
      assert.match(order, /^I want .+\.$/);
    }
  }
});

test('a wrong answer stays on the question and a correct retry earns exactly one star', () => {
  const round = game.createRound(() => 0);
  const { targets: [target], options } = round.questions[0];
  assert.equal(game.answer(round, options.find(option => option !== target).id), 'retry');
  assert.equal(round.index, 0);
  assert.equal(round.stars, 0);
  assert.equal(game.advance(round), false);
  assert.equal(game.answer(round, target.id), 'correct');
  assert.equal(game.answer(round, target.id), 'ignored');
  assert.equal(round.stars, 1);
  assert.equal(round.firstTry, 0);
  assert.equal(game.advance(round), true);
  assert.equal(round.index, 1);
});

test('five first-try answers finish the round and late input cannot change it', () => {
  const round = game.createRound(() => 0);
  for (const { targets: [target] } of round.questions) {
    assert.equal(game.answer(round, target.id), 'correct');
    assert.equal(game.advance(round), true);
  }
  assert.equal(round.index, 5);
  assert.equal(round.stars, 5);
  assert.equal(round.firstTry, 5);
  assert.equal(game.advance(round), false);
  assert.equal(game.answer(round, 'apple'), 'ignored');
});

test('replays retain the best score and unavailable storage still allows play', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(game.readProgress(storage), { clears: 0, best: 0 });
  assert.deepEqual(game.recordClear(storage, 4), { clears: 1, best: 4 });
  assert.deepEqual(game.recordClear(storage, 2), { clears: 2, best: 4 });
  assert.deepEqual(game.readProgress(storage), { clears: 2, best: 4 });
  assert.deepEqual(game.readProgress(undefined), { clears: 0, best: 0 });
  assert.equal(game.recordClear(undefined, 4), null);
});

test('all three stages offer eight distinct words and use their own English pattern', () => {
  const patterns = [/^I want /, /^I have /, /^I like /];
  assert.equal(game.stages.length, 3);
  const audioIds = new Set();
  for (const [index, stage] of game.stages.entries()) {
    assert.equal(stage.items.length, 8);
    for (const item of stage.items) audioIds.add(item.id);
    const round = game.createRound(() => 0, stage);
    assert.equal(round.questions.length, 5);
    assert.equal(new Set(round.questions.map(question => question.targets[0].id)).size, 5);
    for (const { order, targets: [target], translation, options } of round.questions) {
      assert.match(order, patterns[index]);
      assert.ok(translation.includes(target.japanese));
      assert.ok(options.every(option => stage.items.includes(option)));
    }
  }
  assert.equal(audioIds.size, 24);
});

test('new stages track their own best score and keep the original fruit record', () => {
  const values = new Map([['englishQuest.fruitMarket.v1', '{"clears":3,"best":4}']]);
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(game.recordClear(storage, 5, game.stages[1]), { clears: 1, best: 5 });
  assert.deepEqual(game.readProgress(storage, game.stages[0]), { clears: 3, best: 4 });
  assert.deepEqual(game.readProgress(storage, game.stages[2]), { clears: 0, best: 0 });
});

test('challenge uses a two-item sentence, six different options, and matching audio', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const stage of game.stages) {
    const round = game.createRound(() => 0, stage, 'challenge');
    assert.equal(round.difficulty, 'challenge');
    assert.equal(round.questions.length, 5);
    for (const { targets, options, order, audioId } of round.questions) {
      assert.equal(targets.length, 2);
      assert.equal(new Set(options.map(option => option.id)).size, 6);
      assert.ok(targets.every(target => options.includes(target)));
      assert.equal(order, `${stage.prefix} ${targets[0].phrase} and ${targets[1].phrase}.`);
      assert.ok((await readFile(new URL(`./audio/${audioId}.mp3`, import.meta.url))).length > 1000);
    }
  }
});

test('challenge ignores incomplete selections, retries wrong pairs, and accepts either order', () => {
  const round = game.createRound(() => 0, game.stages[0], 'challenge');
  const { targets, options } = round.questions[0];
  const [first, second] = targets.map(target => target.id);
  const wrong = options.find(option => !targets.includes(option)).id;
  assert.equal(game.answer(round, first), 'ignored');
  assert.equal(game.answer(round, [first, first]), 'ignored');
  assert.equal(game.answer(round, [first, wrong]), 'retry');
  assert.equal(game.advance(round), false);
  assert.equal(game.answer(round, [second, first]), 'correct');
  assert.equal(game.answer(round, [second, first]), 'ignored');
  assert.equal(round.stars, 1);
  assert.equal(round.firstTry, 0);
});

test('challenge records are separate from basic records', () => {
  const values = new Map([['englishQuest.fruitMarket.v1', '{"clears":2,"best":3}']]);
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.deepEqual(game.recordClear(storage, 5, game.stages[0], 'challenge'), { clears: 1, best: 5 });
  assert.deepEqual(game.readProgress(storage, game.stages[0], 'challenge'), { clears: 1, best: 5 });
  assert.deepEqual(game.readProgress(storage, game.stages[0]), { clears: 2, best: 3 });
});
