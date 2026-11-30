import { runExperiment, serviceState } from '../public/simulations/cantines-engine.mjs';
import { createCantineScene } from './cantine-scene.js';

const root = document.querySelector('[data-cantine]');
const format = new Intl.NumberFormat('fr-FR');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const duration = 18;
let experiment = runExperiment();
let strategy = 'reservations';
let dayIndex = 0;
let time = reduced.matches ? duration : 0;
let playing = false;
let frame = 0;
let previous = 0;
let scene;
let autoplayed = false;
let inView = false;
const control = name => root.querySelector(`[data-${name}]`);
const row = () => experiment.strategies.find(s => s.id === strategy).days[dayIndex];
const progressAt = t => Math.max(0, Math.min(1, (t - 2) / 14));

function draw() {
  const day = row();
  const progress = progressAt(time);
  const state = serviceState(day, progress);
  scene?.render({ time, prepared: day.prepared, attendance: day.attendance });
  for (const [key, value] of Object.entries({ prepared: day.prepared, arrived: state.arrived, remaining: state.remaining, shortage: state.waitingForBackup })) {
    control(`stat-${key}`).textContent = format.format(value);
  }
  control('timeline').value = time;
  control('clock').textContent = `${Math.floor(time)} / ${duration} s`;
  control('play').textContent = playing ? 'Mettre en pause' : time >= duration ? 'Rejouer le service' : 'Voir le service';
  control('play').setAttribute('aria-pressed', String(playing));
  const stage = time < 2 ? 'Avant le service' : progress < 1 ? 'Le service se déroule' : 'Le service est terminé';
  control('phase').textContent = stage;
  control('context').textContent = `${day.weekdayLabel}, service ${day.day} · ${day.reservations} réservations · ${day.announcedOuting} convives en sortie`;
  if (progress < 1) {
    control('status').textContent = `${day.prepared} portions préparées. ${state.arrived} convives arrivés. ${state.waitingForBackup ? 'Le stock initial est épuisé : une solution complémentaire serait nécessaire.' : 'Les présences se révèlent pendant le service.'}`;
  } else {
    control('status').textContent = `${day.attendance} convives présents : ${day.served} repas servis, ${day.leftovers} portions restantes, ${day.shortages} repas manquants au stock initial.`;
  }
  return { time, strategy, dayIndex, day, ...state };
}

function stop() {
  playing = false;
  cancelAnimationFrame(frame);
  frame = 0;
  previous = 0;
  draw();
}

function tick(timestamp) {
  if (!playing) return;
  if (previous) time = Math.min(duration, time + Math.min((timestamp - previous) / 1000, .1));
  previous = timestamp;
  draw();
  if (time >= duration) stop();
  else frame = requestAnimationFrame(tick);
}

function play() {
  if (time >= duration) time = 0;
  playing = true;
  previous = 0;
  cancelAnimationFrame(frame);
  draw();
  frame = requestAnimationFrame(tick);
}

function setConfig(options = {}) {
  stop();
  if (options.strategy && experiment.strategies.some(s => s.id === options.strategy)) strategy = options.strategy;
  if (Number.isInteger(options.dayIndex)) dayIndex = Math.max(0, Math.min(59, options.dayIndex));
  const margin = options.margin ?? experiment.config.margin;
  const shock = options.shock ?? experiment.config.shock;
  experiment = runExperiment({ seed: options.seed ?? experiment.config.seed, margin, shock });
  control('strategy').value = strategy;
  control('day').value = dayIndex;
  control('day-number').textContent = dayIndex + 1;
  control('margin').value = margin;
  control('margin-number').textContent = `${margin} portions`;
  control('reserve').textContent = experiment.models.calibratedReserve;
  control('shock').checked = shock > 0;
  time = reduced.matches ? duration : 0;
  draw();
  return row();
}

control('play').addEventListener('click', () => playing ? stop() : play());
control('complete').addEventListener('click', () => { stop(); time = duration; draw(); });
control('timeline').addEventListener('input', e => { stop(); time = Number(e.target.value); draw(); });
control('strategy').addEventListener('change', e => setConfig({ strategy: e.target.value }));
control('day').addEventListener('input', e => setConfig({ dayIndex: Number(e.target.value) }));
control('margin').addEventListener('input', e => setConfig({ margin: Number(e.target.value), strategy: 'prudente' }));
control('shock').addEventListener('change', e => setConfig({ shock: e.target.checked ? 20 : 0, dayIndex: 12 }));
document.querySelectorAll('[data-try-strategy]').forEach(button => button.addEventListener('click', () => {
  setConfig({ strategy: button.dataset.tryStrategy, dayIndex: Number(button.dataset.dayIndex ?? 0), margin: 0, shock: 0 });
  root.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth', block: 'start' });
  if (!reduced.matches) play();
}));
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
reduced.addEventListener('change', () => { stop(); if (reduced.matches) { time = duration; draw(); } });

try {
  scene = createCantineScene(control('stage'), { reducedMotion: reduced.matches });
  control('fallback').hidden = true;
} catch (error) {
  control('fallback-note').textContent = 'La vue 3D n’est pas disponible sur cet appareil. Les commandes, les calculs et les résultats restent utilisables.';
  root.dataset.webgl = 'unavailable';
  console.info('Vue de remplacement activée.', error.message);
}

const observer = new IntersectionObserver(entries => {
  inView = entries[0].isIntersecting;
  if (!inView) stop();
  else if (!autoplayed && !reduced.matches && !new URLSearchParams(location.search).has('capture')) {
    autoplayed = true;
    play();
  }
}, { threshold: .18 });
observer.observe(root);
const resizeObserver = new ResizeObserver(() => { scene?.resize(); draw(); });
resizeObserver.observe(control('stage'));

document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const text = button.closest('.ide').querySelector('code').textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copié'; }
  catch { button.textContent = 'Sélectionnez le code'; }
}));

const params = new URLSearchParams(location.search);
if (params.get('mode') === 'scene') document.body.classList.add('standalone');
if (params.has('strategy')) setConfig({ strategy: params.get('strategy') });
draw();
// Absolute-time playback: identical input gives identical figures and pixels.
// Shared surface for a future Remotion wrapper or frame-by-frame video capture.
window.cantineReplay = {
  duration,
  setConfig,
  seek(seconds) { stop(); time = Math.max(0, Math.min(duration, Number(seconds) || 0)); return draw(); },
  renderFrame(number, fps = 30) { return this.seek(number / fps); },
  getState() { return { ...draw(), playing, visible: inView, reducedMotion: reduced.matches }; },
  getExperiment() { return experiment; },
};
window.addEventListener('pagehide', () => {
  stop(); observer.disconnect(); resizeObserver.disconnect(); scene?.dispose();
});
