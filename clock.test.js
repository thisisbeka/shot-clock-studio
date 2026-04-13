const test = require('node:test');
const assert = require('node:assert/strict');
const {Timer, buildPlan, position, formatTime} = require('./clock');
const params = {prep:10,work:20,rest:10,rounds:8};
const plan = buildPlan(params);

test('countdown includes prep, excludes trailing rest', () => {
  assert.equal(plan.total, 240000);
  assert.equal(plan.stages.at(-1).kind, 'work');
  assert.equal(position(plan, 10000).kind, 'work');
  assert.equal(position(plan, 30000).kind, 'rest');
  assert.equal(position(plan, 40000).round, 2);
  assert.equal(position(plan, 240000).kind, 'done');
});
test('no prep or rest', () => {
  const clean = buildPlan({...params, prep:0, rest:0});
  assert.equal(clean.stages.length, 8);
  assert.equal(clean.total, 160000);
});
test('skips elapsed stages, preserves partial seconds across pause', () => {
  let now = 0;
  const timer = new Timer(plan, () => now);
  timer.start();
  now = 41550;
  timer.pause();
  now += 4500;
  assert.equal(timer.current.left, 18450);
  timer.start();
  now += 450;
  assert.equal(timer.current.left, 18000);
  timer.skip();
  assert.equal(timer.current.kind, 'rest');
  assert.equal(timer.running, true);
  timer.reset();
  assert.equal(timer.elapsed, 0);
});
test('skip while paused stays paused', () => {
  const timer = new Timer(plan);
  timer.skip();
  assert.equal(timer.running, false);
  assert.equal(timer.current.kind, 'work');
});
test('display rounds up', () => {
  assert.equal(formatTime(1), '00:01');
  assert.equal(formatTime(60001), '01:01');
  assert.equal(formatTime(3600000), '60:00');
});
test('reject bad settings', () => {
  for (const work of [-2, 0, 1.2, NaN, Infinity, 3601]) {
    assert.throws(() => buildPlan({...params, work}));
  }
});
