'use strict';

function buildPlan({prep, work, rest, rounds}) {
  if (![prep, work, rest, rounds].every(Number.isInteger) ||
      prep < 0 || prep > 600 || work < 1 || work > 3600 ||
      rest < 0 || rest > 3600 || rounds < 1 || rounds > 99) {
    throw new RangeError('Проверьте длительность этапов и число кругов.');
  }
  const stages = [];
  let total = 0;
  function add(kind, seconds, round) {
    if (!seconds) return;
    const duration = seconds * 1000;
    stages.push({kind, start: total, duration, round});
    total += duration;
  }
  add('prep', prep, 1);
  for (let round = 1; round <= rounds; round++) {
    add('work', work, round);
    if (round !== rounds) add('rest', rest, round);
  }
  return {stages, total, rounds};
}

function position(plan, elapsed) {
  const {stages, total, rounds} = plan;
  if (elapsed >= total) return {kind: 'done', round: rounds, fraction: 1, left: 0, remaining: 0};
  const stage = stages.find(s => elapsed < s.start + s.duration);
  const offset = elapsed - stage.start;
  return {...stage, fraction: offset / stage.duration, left: stage.duration - offset,
    remaining: total - elapsed};
}

class Timer {
  constructor(plan, now = () => performance.now()) {
    this.plan = plan;
    this.now = now;
    this.reset();
  }
  reset() {
    this.started = null;
    this.offset = 0;
  }
  get running() { return this.started !== null; }
  get elapsed() {
    return this.offset + (this.running ? this.now() - this.started : 0);
  }
  get current() { return position(this.plan, this.elapsed); }
  start() {
    if (!this.running && this.elapsed < this.plan.total) this.started = this.now();
  }
  pause() {
    this.offset = this.elapsed;
    this.started = null;
  }
  skip() {
    const stage = this.current;
    if (stage.kind === 'done') return;
    this.offset = stage.start + stage.duration;
    if (this.running) this.started = this.now();
  }
}

function formatTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

if (typeof module !== 'undefined') module.exports = {buildPlan, position, Timer, formatTime};
