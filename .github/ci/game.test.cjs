const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
for (const file of ['src/relay.js', 'src/predict.js']) {
  vm.runInContext(readFileSync(file, 'utf8'), context, { filename: file });
}
const { Relay, createPrediction } = vm.runInContext('({ Relay, createPrediction })', context);

test('collecting and banking on each floor credits the cargo exactly once', () => {
  assert.ok(Relay.zones.length);
  for (const stage of Relay.zones.keys()) {
    const game = Relay.make(stage);
    game.direction('right');
    for (let tick = 0; tick < 180 && !game.ready; tick++) game.tick(1 / 90);
    const { score, value, cargo } = game;
    assert.ok(value > 0 && cargo.length > 0);
    game.bank();
    assert.equal(game.ready, false);
    assert.equal(game.banked, cargo.length);
    assert.equal(game.score, score + value);
    game.bank();
    assert.equal(game.score, score + value);
    assert.equal(game.banked, cargo.length);
  }
});

test('forecasting enemy movements leaves the live run untouched', () => {
  const game = Relay.make();
  const predict = createPrediction(game);
  game.direction('right');
  for (let i = 0; i < 90; i++) game.tick(1 / 90);
  const before = JSON.stringify(game);
  predict();
  assert.equal(JSON.stringify(game), before);
});
