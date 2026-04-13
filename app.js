'use strict';

const $ = id => document.getElementById(id);
const fields = ['prep', 'work', 'rest', 'rounds'];
const titles = {prep:'Подготовка', work:'Работа', rest:'Отдых', done:'Готово!'};
let timer;
let frame;

function updatePlan() {
  try {
    const params = Object.fromEntries(fields.map(key => [key, $(key).valueAsNumber]));
    timer = new Timer(buildPlan(params));
    $('error').textContent = '';
    $('play').disabled = false;
    $('total').textContent = formatTime(timer.plan.total);
    for (const button of $('presets').children) {
      button.setAttribute('aria-pressed', button.dataset.plan === Object.values(params).join(','));
    }
    paint();
  } catch (error) {
    $('error').textContent = error.message;
    $('play').disabled = $('skip').disabled = true;
    $('total').textContent = '—';
  }
}

function setText(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}

function paint() {
  cancelAnimationFrame(frame);
  const stage = timer.current;
  const done = stage.kind === 'done';
  if (done) timer.pause();
  const inProgress = timer.running || timer.elapsed > 0;
  $('params').disabled = inProgress;
  $('skip').disabled = done;
  $('reset').disabled = !inProgress;
  $('display').dataset.stage = stage.kind;
  setText('status', done ? 'Финиш' : timer.running ? 'Идёт отсчёт' : inProgress ? 'Пауза' : 'К старту');
  setText('round', 'Круг ' + stage.round + ' / ' + timer.plan.rounds);
  setText('stage', titles[stage.kind]);
  setText('countdown', formatTime(stage.left));
  setText('remaining', 'До конца ' + formatTime(stage.remaining));
  setText('play', done ? 'Повторить' : timer.running ? 'Пауза' : inProgress ? 'Продолжить' : 'Старт');
  $('arc').style.strokeDashoffset = stage.fraction * 100;
  $('progress').firstElementChild.style.width = (1 - stage.remaining / timer.plan.total) * 100 + '%';
  if (timer.running) frame = requestAnimationFrame(paint);
}

$('play').onclick = () => {
  if (timer.current.kind === 'done') timer.reset();
  if (timer.running) timer.pause();
  else timer.start();
  paint();
};
$('skip').onclick = () => { timer.skip(); paint(); };
$('reset').onclick = () => { timer.reset(); paint(); };
for (const key of fields) $(key).oninput = updatePlan;
for (const button of $('presets').children) {
  button.onclick = () => {
    button.dataset.plan.split(',').forEach((value, index) => { $(fields[index]).value = value; });
    updatePlan();
  };
}
document.onkeydown = event => {
  if (event.target.matches('input') || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
  if (event.code === 'Space' && event.target.matches('button:not(#play)')) return;
  if (event.code === 'Space' || event.code === 'ArrowRight') {
    event.preventDefault();
    $(event.code === 'Space' ? 'play' : 'skip').click();
  }
};
$('fullscreen').hidden = !document.fullscreenEnabled;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $('error').textContent = 'Браузер запретил полноэкранный режим.'; }
};
document.onfullscreenchange = () => {
  $('fullscreen').textContent = document.fullscreenElement ? 'Свернуть' : 'На весь экран ⛶';
};
updatePlan();
